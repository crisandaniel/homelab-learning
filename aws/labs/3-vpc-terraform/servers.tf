# The newest Amazon Linux 2023 image for ARM (Graviton).
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-arm64"
}

resource "aws_instance" "web" {
  ami                    = data.aws_ssm_parameter.al2023.insecure_value
  instance_type          = "t4g.micro"
  subnet_id              = aws_subnet.public.id
  vpc_security_group_ids = [aws_security_group.web.id]
  tags                   = { Name = "arch-lab03-ec2-web" }

  # Runs once, at the first boot.
  user_data = <<-EOF
    #!/bin/bash
    dnf install -y nginx
    echo "<h1>Hello from the public subnet</h1>" > /usr/share/nginx/html/index.html
    systemctl enable --now nginx
  EOF

  # The first boot downloads nginx, so the way out must exist before the server.
  depends_on = [
    aws_route.public_internet,
    aws_route_table_association.public,
    aws_vpc_security_group_egress_rule.servers_out,
  ]
}

resource "aws_instance" "app" {
  ami                    = data.aws_ssm_parameter.al2023.insecure_value
  instance_type          = "t4g.micro"
  subnet_id              = aws_subnet.private.id
  vpc_security_group_ids = [aws_security_group.app.id]
  tags                   = { Name = "arch-lab03-ec2-app" }
}

# A private way in: shell on servers without a public IP and without SSH keys. Free.
resource "aws_ec2_instance_connect_endpoint" "main" {
  subnet_id          = aws_subnet.private.id
  security_group_ids = [aws_security_group.connect.id]
  preserve_client_ip = false # the servers see the endpoint, so its security group works as source
  tags               = { Name = "arch-lab03-eice" }
}
