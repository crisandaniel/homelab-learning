# Costs money every hour, so it is off until step 5.
variable "enable_nat" {
  description = "Create the NAT Gateway and the private route to it"
  type        = bool
  default     = false
}

resource "aws_eip" "nat" {
  count      = var.enable_nat ? 1 : 0
  domain     = "vpc"
  tags       = { Name = "arch-lab03-eip-nat" }
  depends_on = [aws_internet_gateway.main]
}

# It sits in the PUBLIC subnet: it needs the internet itself.
resource "aws_nat_gateway" "main" {
  count         = var.enable_nat ? 1 : 0
  allocation_id = aws_eip.nat[0].id
  subnet_id     = aws_subnet.public.id
  tags          = { Name = "arch-lab03-nat" }
  depends_on    = [aws_route.public_internet, aws_route_table_association.public]
}

resource "aws_route" "private_internet" {
  count                  = var.enable_nat ? 1 : 0
  route_table_id         = aws_route_table.private.id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.main[0].id
}
