# Security groups: who may talk to whom. Replies are always allowed (stateful).

resource "aws_security_group" "connect" {
  name        = "arch-lab03-sg-connect"
  description = "Lets the Instance Connect Endpoint reach the servers over SSH"
  vpc_id      = aws_vpc.main.id
  tags        = { Name = "arch-lab03-sg-connect" }
}

resource "aws_security_group" "web" {
  name        = "arch-lab03-sg-web"
  description = "Public web page for everyone, SSH only from the endpoint"
  vpc_id      = aws_vpc.main.id
  tags        = { Name = "arch-lab03-sg-web" }
}

resource "aws_security_group" "app" {
  name        = "arch-lab03-sg-app"
  description = "Private server, reachable only from the endpoint"
  vpc_id      = aws_vpc.main.id
  tags        = { Name = "arch-lab03-sg-app" }
}

locals {
  servers = {
    web = aws_security_group.web.id
    app = aws_security_group.app.id
  }
}

resource "aws_vpc_security_group_ingress_rule" "web_http" {
  security_group_id = aws_security_group.web.id
  description       = "Visitors open the web page"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

# The source is a security group, not an IP: only the endpoint, wherever it is.
resource "aws_vpc_security_group_ingress_rule" "ssh_from_connect" {
  for_each                     = local.servers
  security_group_id            = each.value
  description                  = "Admin shell through the endpoint, no SSH open to the internet"
  referenced_security_group_id = aws_security_group.connect.id
  ip_protocol                  = "tcp"
  from_port                    = 22
  to_port                      = 22
}

resource "aws_vpc_security_group_egress_rule" "connect_to_servers" {
  for_each                     = local.servers
  security_group_id            = aws_security_group.connect.id
  description                  = "The endpoint only needs SSH to the servers"
  referenced_security_group_id = each.value
  ip_protocol                  = "tcp"
  from_port                    = 22
  to_port                      = 22
}

# Both servers may go out. The private one still cannot: it has no route.
resource "aws_vpc_security_group_egress_rule" "servers_out" {
  for_each          = local.servers
  security_group_id = each.value
  description       = "Updates and calls to other services"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}
