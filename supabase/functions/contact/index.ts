import { Webhook } from "npm:svix@1.62.0";
import { handler } from "./handler.js";

Deno.serve(handler(Deno.env.toObject(), fetch, (secret: string, body: string, headers: Headers) =>
  new Webhook(secret).verify(body, Object.fromEntries(headers))));
