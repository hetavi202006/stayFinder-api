output "instance_id" {
  value       = aws_instance.stayfinder.id
  description = "Set as the GitHub Actions variable STAYFINDER_EC2_INSTANCE_ID."
}
output "public_ip" {
  value       = aws_instance.stayfinder.public_ip
  description = "Public IPv4 address for the StayFinder HTTP endpoint."
}
output "application_url" {
  value       = "http://${aws_instance.stayfinder.public_dns}"
  description = "HTTP endpoint. Add TLS and a domain before production use."
}
output "github_actions_role_arn" {
  value       = aws_iam_role.github_actions.arn
  description = "Set as the GitHub Actions variable AWS_ROLE_TO_ASSUME."
}
output "cloudwatch_log_groups" {
  value = [aws_cloudwatch_log_group.docker.name, aws_cloudwatch_log_group.system.name]
}

output "cloudwatch_alarm_topic_arn" {
  value       = aws_sns_topic.alerts.arn
  description = "Subscribe an email recipient via alarm_email and confirm the SNS subscription."
}
