import MainApp from "@/components/MainApp";

export const metadata = {
  title: "Impromptu Speaking - Random Topic Generator & Speech Recorder",
  description: "Practice impromptu public speaking, prepare for behavioral interviews using frameworks (STAR, PREP, PPF, MECE), learn vocabulary, and transcribe your speech using AI.",
  alternates: {
    canonical: "https://speechtopicgen.com",
  },
};

export default function Home() {
  return (
    <main className="w-full flex-grow flex flex-col justify-between">
      <MainApp />
    </main>
  );
}
