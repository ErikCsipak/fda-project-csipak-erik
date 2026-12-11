resource "google_compute_network" "lyfepulse" {
  name                    = var.network_name
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "lyfepulse" {
  name          = "${var.network_name}-subnet"
  ip_cidr_range = var.subnet_cidr
  region        = var.region
  network       = google_compute_network.lyfepulse.id
}

resource "google_compute_firewall" "ssh" {
  name      = "${var.network_name}-allow-ssh"
  network   = google_compute_network.lyfepulse.name
  direction = "INGRESS"

  source_ranges = [var.allowed_ssh_cidr]
  target_tags   = ["lyfepulse-vm"]

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }
}

resource "google_compute_firewall" "http" {
  name      = "${var.network_name}-allow-http"
  network   = google_compute_network.lyfepulse.name
  direction = "INGRESS"

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["lyfepulse-vm"]

  allow {
    protocol = "tcp"
    ports    = ["80"]
  }
}

resource "google_compute_address" "lyfepulse" {
  name         = "${var.network_name}-ip"
  address_type = "EXTERNAL"
  region       = var.region
}

resource "google_compute_instance" "lyfepulse" {
  name                      = "lyfepulse-app"
  machine_type              = var.machine_type
  zone                      = var.zone
  allow_stopping_for_update = true
  tags                      = ["lyfepulse-vm"]

  boot_disk {
    initialize_params {
      image = "projects/ubuntu-os-cloud/global/images/family/ubuntu-2404-lts-amd64"
      size  = var.boot_disk_size_gb
      type  = "pd-balanced"
    }
  }

  network_interface {
    network    = google_compute_network.lyfepulse.id
    subnetwork = google_compute_subnetwork.lyfepulse.id

    access_config {
      nat_ip = google_compute_address.lyfepulse.address
    }
  }

  metadata = {
    "block-project-ssh-keys" = "TRUE"
    "ssh-keys"               = "${var.ssh_user}:${trimspace(file(pathexpand(var.ssh_public_key_path)))}"
  }

  labels = {
    application = "lyfepulse"
    managed-by  = "opentofu"
  }
}
