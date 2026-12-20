import type { AppProps } from "next/app";
import "../app/globals.css";
import Head from "next/head";
import { SnackbarProvider } from "@/components/Snackbar";
import { RegistrationSession } from "@/components/registration/RegistrationSession";

function MyApp({ Component, pageProps, router }: AppProps) {
  const page = <Component {...pageProps} />;
  const registration = router.pathname === "/inscriere" || router.pathname === "/inscriere/confirmare";
  return (
    <>
      {process.env.NODE_ENV === "production" && <Head>
        <script
          id="google-analytics-script"
          dangerouslySetInnerHTML={{
            __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-WLEBDLC830', {
              page_path: window.location.pathname,
            });
          `,
          }}
        />
      </Head>}
      <SnackbarProvider />
      {registration ? <RegistrationSession>{page}</RegistrationSession> : page}
    </>
  );
}

export default MyApp;
