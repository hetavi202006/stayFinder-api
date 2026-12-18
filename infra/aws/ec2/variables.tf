variable "aws_region" {
  description = "AWS region for the StayFinder deployment."
  type        = string
  default     = "ap-south-1"
}
variable "instance_type" {
  description = "EC2 size. t3.small is a practical starting point for Docker Compose."
  type        = string
  default     = "t3.small"
}
variable "github_oidc_provider_arn" {
  description = "ARN of the GitHub Actions OIDC provider already registered in this AWS account."
  type        = string
}
variable "github_repository" {
  description = "GitHub repository allowed to deploy, in owner/name form."
  type        = string
  default     = "hetavi202006/stayFinder-api"
}
variable "log_retention_days" {
  type    = number
  default = 14
}
variable "alarm_email" {
  description = "Optional email address for CloudWatch alarm notifications. The recipient must confirm the SNS subscription."
  type        = string
  default     = ""
}
