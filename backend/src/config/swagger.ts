import { readFileSync } from "node:fs";
import { parse } from "yaml";
import swaggerUi from "swagger-ui-express";
import type { Express } from "express";

// https://virangaj.medium.com/how-to-add-swagger-to-a-node-js-typescript-application-b5496deba7e6
const specPath = new URL("../../openapi.yaml", import.meta.url);
const openapiYaml = readFileSync(specPath, "utf8");
const openapiDocument = parse(openapiYaml);

if (!openapiDocument || typeof openapiDocument !== "object" || !("paths" in openapiDocument)) {
    throw new Error(`Invalid OpenAPI spec at ${specPath.href}`);
}

if (openapiDocument.openapi !== "3.1.0") {
    throw new Error(`OpenAPI spec must be version 3.1.0, got: ${openapiDocument.openapi}`);
}

export function mountSwagger(app: Express) {
    app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDocument));

    app.get("/openapi.yaml", (_req, res) => {
        res.type("application/yaml").send(openapiYaml);
    });
}