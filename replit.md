# Overview

The Suricata Security Hub is a comprehensive cybersecurity monitoring platform that combines network intrusion detection, honeypot services, and real-time threat analysis. Built with a modern React frontend and Node.js/Express backend, the system provides security professionals with advanced monitoring capabilities including real-time alerts, network traffic analysis, and deception-based threat detection.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript for type safety and modern development practices
- **UI Library**: Shadcn/ui components built on Radix UI primitives for accessibility and consistency
- **Styling**: Tailwind CSS with custom cybersecurity dark theme using CSS variables
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket integration for live updates and notifications

## Backend Architecture
- **Core Framework**: Express.js with TypeScript for robust API development
- **Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Authentication**: Replit Auth integration with session-based authentication using connect-pg-simple
- **Service Architecture**: Modular service layer with separate classes for Suricata, honeypot, and Git operations
- **Real-time Features**: WebSocket server for pushing live security events to clients
- **Error Handling**: Comprehensive error handling with proper HTTP status codes and user feedback

## Security Monitoring Components
- **Suricata Integration**: Direct integration with Suricata IDS for network intrusion detection
- **Honeypot Services**: Multi-service honeypots simulating SSH, HTTP, and FTP to detect attackers
- **Network Traffic Analysis**: Real-time packet processing and traffic pattern analysis
- **Alert Management**: Comprehensive alert system with severity classification and resolution tracking
- **Rule Management**: Dynamic Suricata rule management with custom rule creation and updates

## Data Storage Design
- **Primary Database**: PostgreSQL with Drizzle schema definitions for type safety
- **Session Storage**: Dedicated sessions table for Replit Auth compatibility
- **Security Data**: Structured tables for alerts, honeypot interactions, network traffic, and system metrics
- **Audit Trail**: Comprehensive logging of security events and user actions

## External Service Integration
- **Git Repository Management**: Automated cloning and updating of Suricata configurations from external repositories
- **System Process Management**: Integration with system services for Suricata control and monitoring
- **Geographic Data**: IP geolocation for threat mapping and attack source identification

# External Dependencies

## Database and ORM
- **PostgreSQL**: Primary database using Neon serverless PostgreSQL
- **Drizzle ORM**: Type-safe database operations with schema validation
- **connect-pg-simple**: PostgreSQL session store for Replit Auth compatibility

## Authentication and Security
- **Replit Auth**: OpenID Connect integration for secure user authentication
- **Passport.js**: Authentication middleware with OpenID Connect strategy
- **express-session**: Session management with PostgreSQL backing store

## Frontend Libraries
- **React Ecosystem**: React 18 with TypeScript, Vite for build tooling
- **UI Components**: Comprehensive Radix UI component library via Shadcn/ui
- **Data Fetching**: TanStack Query for server state management and real-time updates
- **Styling**: Tailwind CSS with custom design system and responsive layouts
- **Charts and Visualization**: Recharts for security analytics and data visualization

## System Integration
- **Node.js Process Management**: Child process integration for system commands
- **WebSocket Communication**: Real-time bidirectional communication for live updates
- **File System Operations**: Configuration file management and log processing
- **Network Operations**: Integration with system networking tools and utilities

## Development and Build Tools
- **TypeScript**: Full-stack type safety with shared schema definitions
- **Vite**: Modern build tooling with hot module replacement
- **ESBuild**: Production bundling for optimized server deployment
- **PostCSS**: CSS processing with Tailwind CSS integration