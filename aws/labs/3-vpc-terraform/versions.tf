terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region  = "eu-central-1"
  profile = "sandbox-admin" # always the sandbox account, whatever AWS_PROFILE says

  # Put on every resource, so the SCP and the tag policy from lab 2 accept them.
  default_tags {
    tags = {
      project      = "arch-course"
      lab          = "03-vpc"
      owner        = "daniel"
      "managed-by" = "terraform"
    }
  }
}
