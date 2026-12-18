data "aws_vpc" "default" {
  default = true
}
data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}
data "aws_ami" "al2023" {
  most_recent = true
  owners      = ["amazon"]
  filter {
    name   = "name"
    values = ["al2023-ami-2023.*-x86_64"]
  }
  filter {
    name   = "architecture"
    values = ["x86_64"]
  }
}

resource "aws_security_group" "stayfinder" {
  name        = "stayfinder-web"
  description = "Public HTTP only; administration uses AWS Systems Manager Session Manager."
  vpc_id      = data.aws_vpc.default.id
  ingress {
    description = "HTTP API and frontend"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = { Name = "stayfinder-web" }
}

resource "aws_iam_role" "ec2" {
  name = "stayfinder-ec2-role"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action = "sts:AssumeRole"
    }]
  })
}
resource "aws_iam_role_policy_attachment" "ssm" {
  role       = aws_iam_role.ec2.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}
resource "aws_iam_role_policy_attachment" "cloudwatch" {
  role       = aws_iam_role.ec2.name
  policy_arn = "arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy"
}
resource "aws_iam_instance_profile" "ec2" {
  name = "stayfinder-ec2-profile"
  role = aws_iam_role.ec2.name
}

resource "aws_cloudwatch_log_group" "docker" {
  name              = "/stayfinder/docker"
  retention_in_days = var.log_retention_days
}
resource "aws_cloudwatch_log_group" "system" {
  name              = "/stayfinder/system"
  retention_in_days = var.log_retention_days
}

resource "aws_instance" "stayfinder" {
  ami                         = data.aws_ami.al2023.id
  instance_type               = var.instance_type
  subnet_id                   = data.aws_subnets.default.ids[0]
  vpc_security_group_ids      = [aws_security_group.stayfinder.id]
  iam_instance_profile        = aws_iam_instance_profile.ec2.name
  associate_public_ip_address = true
  user_data_replace_on_change = true
  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    docker_log_group  = aws_cloudwatch_log_group.docker.name
    system_log_group  = aws_cloudwatch_log_group.system.name
    aws_region        = var.aws_region
  })
  root_block_device {
    volume_type           = "gp3"
    volume_size           = 20
    encrypted             = true
    delete_on_termination = true
  }
  metadata_options {
    http_endpoint = "enabled"
    http_tokens   = "required"
  }
  tags = { Name = "stayfinder-app" }
}

resource "aws_cloudwatch_metric_alarm" "cpu_high" {
  alarm_name          = "stayfinder-ec2-cpu-high"
  alarm_description   = "EC2 CPU utilization is above 75% for two consecutive 5-minute periods."
  namespace           = "AWS/EC2"
  metric_name         = "CPUUtilization"
  statistic           = "Average"
  period              = 300
  evaluation_periods  = 2
  threshold           = 75
  comparison_operator = "GreaterThanOrEqualToThreshold"
  dimensions          = { InstanceId = aws_instance.stayfinder.id }
  treat_missing_data  = "notBreaching"
}
resource "aws_cloudwatch_metric_alarm" "status_check" {
  alarm_name          = "stayfinder-ec2-status-check-failed"
  alarm_description   = "EC2 instance or system status check failed."
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 2
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  dimensions          = { InstanceId = aws_instance.stayfinder.id }
  treat_missing_data  = "notBreaching"
}

resource "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
  thumbprint_list = [
    "6938fd4d98bab03faadb97b34396831e3780aea1",
    "1b511abead59c6ce207077c0bf0e0043b1382612"
  ]
}

data "aws_iam_policy_document" "github_trust" {
  statement {
    effect  = "Allow"
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["repo:${var.github_repository}:ref:refs/heads/main"]
    }
  }
}
resource "aws_iam_role" "github_actions" {
  name               = "stayfinder-github-actions-deploy"
  assume_role_policy = data.aws_iam_policy_document.github_trust.json
}
data "aws_caller_identity" "current" {}
data "aws_region" "current" {}
resource "aws_iam_role_policy" "github_ssm_deploy" {
  name = "stayfinder-ssm-deploy"
  role = aws_iam_role.github_actions.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = ["ssm:SendCommand"]
        Resource = [
          "arn:aws:ssm:${var.aws_region}::document/AWS-RunShellScript",
          aws_instance.stayfinder.arn
        ]
      },
      {
        Effect = "Allow"
        Action = ["ssm:GetCommandInvocation", "ssm:ListCommandInvocations", "ssm:ListCommands", "ec2:DescribeInstances"]
        Resource = "*"
      }
    ]
  })
}

resource "aws_sns_topic" "alerts" {
  name = "stayfinder-cloudwatch-alerts"
}
resource "aws_sns_topic_subscription" "email" {
  count     = var.alarm_email == "" ? 0 : 1
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}
resource "aws_cloudwatch_metric_alarm" "memory_high" {
  alarm_name          = "stayfinder-memory-high"
  alarm_description   = "Host memory usage is above 85% for two consecutive minutes."
  namespace           = "StayFinder/Host"
  metric_name         = "mem_used_percent"
  statistic           = "Average"
  period              = 60
  evaluation_periods  = 2
  threshold           = 85
  comparison_operator = "GreaterThanOrEqualToThreshold"
  dimensions          = { InstanceId = aws_instance.stayfinder.id }
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
resource "aws_cloudwatch_metric_alarm" "cpu_notification" {
  alarm_name          = "stayfinder-host-cpu-high"
  alarm_description   = "Host CPU usage is above 85% for two consecutive minutes."
  namespace           = "StayFinder/Host"
  metric_name         = "cpu_usage_active"
  statistic           = "Average"
  period              = 60
  evaluation_periods  = 2
  threshold           = 85
  comparison_operator = "GreaterThanOrEqualToThreshold"
  dimensions          = { InstanceId = aws_instance.stayfinder.id }
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
resource "aws_cloudwatch_metric_alarm" "status_notification" {
  alarm_name          = "stayfinder-instance-status-notification"
  alarm_description   = "EC2 status check failure notification."
  namespace           = "AWS/EC2"
  metric_name         = "StatusCheckFailed"
  statistic           = "Maximum"
  period              = 60
  evaluation_periods  = 2
  threshold           = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  dimensions          = { InstanceId = aws_instance.stayfinder.id }
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
