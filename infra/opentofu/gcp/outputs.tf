output "vm_public_ip" {
  description = "Static public IPv4 address of the application VM."
  value       = google_compute_address.lyfepulse.address
}

output "ssh_user" {
  description = "SSH username configured on the VM."
  value       = var.ssh_user
}

output "ssh_command" {
  description = "Command to connect to the application VM."
  value       = "ssh ${var.ssh_user}@${google_compute_address.lyfepulse.address}"
}
