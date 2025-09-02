# Overview

The Suricata Security Portal is a comprehensive cybersecurity monitoring and management platform built with Flask. It provides real-time network intrusion detection, honeypot monitoring, network device discovery, and security alert management. The system integrates with Suricata IDS to monitor network traffic, implements honeypot services for threat detection, and offers a web-based dashboard for security administrators to monitor their network infrastructure.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Web Framework**: Flask with Jinja2 templating engine
- **UI Framework**: Bootstrap 5 with dark cybersecurity theme
- **JavaScript**: Vanilla JavaScript for real-time dashboard updates
- **Styling**: Custom CSS with cybersecurity-focused dark theme using CSS variables
- **Icons**: FontAwesome for consistent iconography

## Backend Architecture
- **Core Framework**: Flask web application with modular service architecture
- **Service Layer**: Separate service classes for network monitoring (`NetworkMonitor`) and honeypot operations (`HoneypotService`)
- **Configuration Management**: Centralized configuration class with environment variable support
- **Threading**: Multi-threaded approach for concurrent monitoring services
- **Error Handling**: Graceful degradation with fallback mechanisms for missing dependencies

## Security Monitoring Components
- **Suricata Integration**: Monitors Suricata IDS service status and processes EVE JSON logs
- **Network Scanning**: Uses python-nmap for network device discovery with fallback when unavailable
- **Honeypot Services**: Multi-port honeypot listeners on common service ports (SSH, HTTP, FTP, etc.)
- **Alert Processing**: Real-time security alert parsing and categorization

## Data Processing
- **Log Analysis**: Processes Suricata EVE JSON format logs for security events
- **Statistics Aggregation**: Collects and maintains statistics for devices, alerts, and honeypot interactions
- **Real-time Updates**: Background threads for continuous monitoring and data collection

## External Integrations
- **System Service Management**: Uses systemctl for Suricata service status monitoring
- **Network Operations**: Subprocess calls for network scanning and system commands
- **Process Monitoring**: psutil for system resource monitoring

# External Dependencies

## Core Dependencies
- **Flask**: Web framework with CORS support
- **python-nmap**: Network scanning capabilities (optional with graceful fallback)
- **psutil**: System and process monitoring
- **requests**: HTTP client for external API communications

## System Integrations
- **Suricata IDS**: Network intrusion detection system integration
- **Systemd**: Service management for Suricata monitoring
- **Linux System Commands**: Network scanning and system status checks

## Optional Integrations
- **Telegram Bot API**: Alert notifications (configured via environment variables)
- **Network Router Management**: Router status monitoring (configurable endpoints)

## File System Dependencies
- **Suricata Logs**: EVE JSON log file at `/var/log/suricata/eve.json`
- **Static Assets**: CSS, JavaScript, and template files for web interface
- **Configuration**: Environment variables for external service credentials

## Network Components
- **Socket Programming**: Low-level socket listeners for honeypot services
- **Network Scanning**: Subnet scanning for device discovery
- **Multi-port Monitoring**: Simultaneous monitoring of multiple network ports