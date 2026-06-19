import { Plus_Jakarta_Sans, Mansalva } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

// Handwritten display font for the interview framework wordmarks.
const mansalva = Mansalva({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-mansalva",
});

export const metadata = {
  title: "Impromptu Speaking - Random Topic Generator & Speech Recorder",
  description: "Improve your public speaking skills with spontaneous topics, structured frameworks, and real-time Speech-to-Text translation.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${plusJakartaSans.variable} ${mansalva.variable} antialiased`}>
      <body className="bg-slate-50 text-slate-900 font-sans min-h-[100dvh] flex flex-col">
        {children}
      </body>
    </html>
  );
}
