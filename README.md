# Campionatul 5C results

This Next.js frontend loads race results from the Campionatul 5C API and receives live updates over SignalR.

## Development

Use Node.js 24 or newer. To start both apps with a local database and sample draft, run `bash ../api/infra/dev.sh` and open `http://localhost:3000/admin`. To start only the frontend, install dependencies with `npm ci` and run `npm run dev`. The development API defaults to `http://localhost:5080` and can be overridden with `NEXT_PUBLIC_API_BASE_URL`.

Run `npm run lint` and `npm run build` to check the app.

## Static deployment

The [AWS deployment workflow](.github/workflows/deploy-aws.yml) builds and deploys after each push to `master`. It uploads new assets to S3 before publishing the entry pages and waits for CloudFront invalidation. The workflow uses an AWS role through GitHub OIDC.

Set `NEXT_PUBLIC_API_BASE_URL` to the public HTTPS address of the API and run `npm run build:static`. The address is embedded at build time. Upload the contents of `out/` to the S3 origin. Use CloudFront over HTTPS with `index.html` as the default root object. The API endpoint must be reachable over HTTPS and accept WebSocket connections for live results.

The staff and registration pages export to `out/admin/index.html` and `out/inscriere/index.html`. Configure CloudFront to resolve these routes with or without a trailing slash. The frontend and staff API must use the same site, and the API's `Staff:AllowedOrigins` list must include the frontend origin.
