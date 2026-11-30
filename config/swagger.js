
import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "Personal Finance Tracker API",
      version: "1.0.0",
      description: `
API documentation for Personal Finance Tracker.

This API allows users to:
- Register and login
- Manage their profiles
- Manage categories
- Track income and expenses
- Manage budgets
- Generate financial reports
      `
    },

    servers: [
      {
        url: process.env.API_URL || "http://localhost:310",
        description:
          process.env.NODE_ENV === "production"
            ? "Production Server (Render)"
            : "Local Development Server"
      }
    ],

    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT token here."
        }
      }
    }
  },

  apis: ["./routes/*.js"]
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
