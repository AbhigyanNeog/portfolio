import nodemailer from "npm:nodemailer@11.4.1";
import { handler } from "./handler.js";

Deno.serve(handler(Deno.env.toObject(), fetch, nodemailer));
