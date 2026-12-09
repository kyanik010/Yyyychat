/// <reference types="@cloudflare/workers-types" />

interface Env {
  ASSETS: Fetcher;
  MATCHMAKER: DurableObjectNamespace;
  TURNSTILE_SECRET_KEY: string;
  TURNSTILE_SITE_KEY: string;
  TICKET_SECRET: string;
}