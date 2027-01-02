output "web_url" {
  value = "http://${aws_instance.web.public_ip}"
}

output "web_private_ip" {
  value = aws_instance.web.private_ip
}

output "app_private_ip" {
  value = aws_instance.app.private_ip
}

output "nat_public_ip" {
  value = one(aws_eip.nat[*].public_ip)
}
