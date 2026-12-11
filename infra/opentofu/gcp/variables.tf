variable "project_id" {
  description = "Existing Google Cloud project ID with billing enabled."
  type        = string
}

variable "region" {
  description = "Google Cloud region for the VM and static IP."
  type        = string
  default     = "europe-west3"
}

variable "zone" {
  description = "Compute Engine zone for the VM."
  type        = string
  default     = "europe-west3-a"
}

variable "machine_type" {
  description = "Compute Engine machine type."
  type        = string
  default     = "e2-medium"
}

variable "boot_disk_size_gb" {
  description = "Boot disk capacity in GB."
  type        = number
  default     = 30

  validation {
    condition     = var.boot_disk_size_gb >= 20
    error_message = "The boot disk must be at least 20 GB."
  }
}

variable "ssh_user" {
  description = "Linux account name associated with the SSH public key."
  type        = string
  default     = "lyfepulse"
}

variable "ssh_public_key_path" {
  description = "Path to the SSH public key file on the machine running OpenTofu."
  type        = string
  default     = "~/.ssh/lyfepulse-gcp.pub"
}

variable "allowed_ssh_cidr" {
  description = "Trusted public IPv4 CIDR allowed to SSH to the VM, for example 203.0.113.10/32."
  type        = string

  validation {
    condition     = can(cidrnetmask(var.allowed_ssh_cidr)) && var.allowed_ssh_cidr != "0.0.0.0/0"
    error_message = "allowed_ssh_cidr must be a restricted IPv4 CIDR range, not 0.0.0.0/0."
  }
}

variable "network_name" {
  description = "Name of the dedicated VPC network."
  type        = string
  default     = "lyfepulse-network"
}

variable "subnet_cidr" {
  description = "IPv4 range for the VM subnet."
  type        = string
  default     = "10.20.0.0/24"

  validation {
    condition     = can(cidrnetmask(var.subnet_cidr))
    error_message = "subnet_cidr must be a valid IPv4 CIDR range."
  }
}
