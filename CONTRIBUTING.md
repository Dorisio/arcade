# Contributing to Dorisio Arcade

Thank you for your interest in contributing to Dorisio! This document provides guidelines and instructions for contributing.

## Getting Started

Before you start, please read our [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) to understand our community standards.

## How to Contribute

### Filing Issues

When reporting a bug or suggesting a feature:

1. Check existing issues to avoid duplicates
2. Use the appropriate issue template (bug report or feature request)
3. Provide clear, detailed descriptions and steps to reproduce
4. Include screenshots or logs when relevant

### Which Repo?

- **arcade**: React/Next.js UI, components, pages, and UI logic
- **backend**: API, authentication, payments, database services
- **sdk**: Client libraries for wallet integration and API interaction
- **.github-org**: Organization-level documentation and governance

## Branch Naming Conventions

Use descriptive branch names with the following format:

```
<type>/<issue-number>-<description>
```

Types:

- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `docs/` - Documentation updates
- `chore/` - Maintenance tasks
- `test/` - Test additions or updates

Examples:

- `feature/123-user-profile-page`
- `fix/456-wallet-balance-display`
- `docs/789-update-readme`

## Commit Conventions

Follow conventional commits for clarity and automated changelog generation:

```
<type>(<scope>): <subject>

<body>

<footer>
```

Types:

- `feat:` - A new feature
- `fix:` - A bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, semicolons, etc.)
- `refactor:` - Code refactoring
- `perf:` - Performance improvements
- `test:` - Test additions or updates
- `chore:` - Build, dependencies, or tooling changes
- `ci:` - CI/CD configuration changes

Example:

```
feat(wallet): add balance refresh functionality

- Implement automatic balance sync every 30 seconds
- Add visual indicator for refresh status
- Update tests for new refresh logic

Closes #123
```

## Pull Request Process

1. Create a branch from `main` following naming conventions
2. Make your changes with clear, atomic commits
3. Write or update tests for your changes
4. Update documentation as needed
5. Push to your branch and create a Pull Request
6. Ensure CI checks pass
7. Request review from maintainers
8. Address review feedback

## Development Setup

See the project README for development environment setup instructions.

## Required Checks Before Opening a PR

From the repository root, run the checks that apply to your change:

```bash
pnpm lint
pnpm type-check
pnpm test -- --runInBand
pnpm build
```

For API consumer changes, also run `pnpm test:contract`. If a check cannot be
run locally, explain why in the PR description and include the closest
available validation.

## Code Standards

- Follow the existing code style in the project
- Use TypeScript for type safety
- Write meaningful comments for complex logic
- Keep functions focused and testable
- Add tests for new features and bug fixes

## Review Process

Maintainers review correctness, accessibility, security, test coverage, and
backward compatibility. A PR should have one clear purpose, link the issue it
resolves with a standalone `Closes #<issue-number>` line, and keep generated
artifacts and unrelated refactors out of the diff. Reviewers may request
changes; contributors should push follow-up commits to the same branch and
reply to each requested change.

## Testing Guidelines

Arcade uses [Vitest](https://vitest.dev/) with [React Testing Library](https://testing-library.com/react) for testing. We maintain a minimal test scaffold to keep the codebase lightweight while ensuring critical functionality works.

### Writing Tests

Place test files in `__tests__` directories adjacent to the code they test:

```
src/
  utils/
    __tests__/
      validators.test.ts
    validators.ts
  components/
    __tests__/
      button.test.tsx
    button.tsx
  hooks/
    __tests__/
      use-debounce.test.ts
    use-debounce.ts
```

### Test Structure

Tests follow a simple, readable structure:

```typescript
import { describe, it, expect } from "vitest";

describe("Feature Name", () => {
  describe("Specific behavior", () => {
    it("does something specific", () => {
      // Arrange
      const input = "test";

      // Act
      const result = doSomething(input);

      // Assert
      expect(result).toBe("expected");
    });
  });
});
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test

# Run tests once (CI mode)
pnpm test:run

# Run specific test file
pnpm test -- src/utils/__tests__/validators.test.ts
```

### What to Test

- **Utilities**: Pure functions with clear inputs and outputs
- **Hooks**: State changes, side effects, edge cases
- **Components**: Rendering, user interactions, accessibility
- **API integration**: Happy path and error scenarios

### What Not to Test

- Third-party library behavior
- Complex implementation details unrelated to user behavior
- Code that is straightforward and unlikely to break

### Best Practices

1. **Test behavior, not implementation**: Write tests that describe what the code does, not how it does it
2. **Keep tests focused**: Each test should verify one behavior
3. **Use descriptive names**: Test names should explain what is being tested
4. **Mock external dependencies**: Mock API calls, timers, and external services
5. **Test accessibility**: When testing components, verify ARIA attributes and keyboard navigation where relevant

### Example Tests

See these files for testing patterns:

- `src/utils/__tests__/validators.test.ts` - Utility function testing
- `src/components/__tests__/button.test.tsx` - Component testing
- `src/hooks/__tests__/use-debounce.test.ts` - Hook testing

## Questions?

Feel free to open an issue with the `question` label or reach out to the maintainers.

Thank you for contributing!
