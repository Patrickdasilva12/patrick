// Carrega o .env (Node 22+) para os testes de integração
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
