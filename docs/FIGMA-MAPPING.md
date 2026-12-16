# Figma mapping and outstanding requirements

Reference prototype: https://www.figma.com/proto/WV1Q0XIQoSTixPJzgkw0sF/Figma-basics?node-id=765-224

The frame contents were not available in the generation environment. The provisional UI uses a responsive workspace sidebar and indigo design tokens. It is not claimed to match the linked prototype.

To align with the actual design:
1. Provide accessible Figma design frames or export the screen images with navigation/interaction notes.
2. Map frames to routes in `nuxt-app/pages/`, identify missing business workflows and roles.
3. Extract colors, spacing, typography, components and responsive behavior; update `assets/main.scss` and reusable components.
4. Confirm the seven original database layers, field definitions, relations and existing API contracts before changing the Prisma schema.
5. Confirm provider workflows, currencies, invoicing requirements, tenant boundaries, roles and deployment environment.
6. Add visual regression tests with approved reference screenshots and run API/E2E tests.
