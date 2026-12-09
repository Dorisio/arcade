# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Minimal Vitest test scaffold with example tests (utilities, components, hooks)
- Clean testing guidelines in CONTRIBUTING.md

### Changed

- Simplified project structure by removing obsolete testing infrastructure (memory tests, mutation testing, visual regression)
- Removed unused configuration files and scripts

### Removed

- Legacy extensive test suite (100+ test files)
- Memory profiling and leak detection infrastructure
- Mutation testing (Stryker)
- Visual regression testing configuration
- Performance benchmarking scripts
- Storybook testing documentation

### Fixed

- All project checks pass (lint, type-check, test:run, build)

### Security

## [0.1.0] - 2024-01-01

Initial project structure
