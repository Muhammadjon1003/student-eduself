import { useParams } from "react-router-dom";
import MockRunner from "@/components/mock/MockRunner";

const SECTIONS: Record<string, { name: string; count: number; minutes: number; style: string }> = {
  math: { name: "SAT Math", count: 44, minutes: 70, style: "sat-math" },
  rw: { name: "SAT Reading & Writing", count: 54, minutes: 64, style: "sat-rw" },
  full: { name: "Full Digital SAT Mock", count: 98, minutes: 134, style: "sat-full" },
};

const MockSat = () => {
  const { section } = useParams<{ section: string }>();
  const cfg = SECTIONS[section || "math"] || SECTIONS.math;
  return (
    <MockRunner
      config={{
        title: cfg.name,
        subtitle: "SAT mock exam",
        subject: cfg.name,
        topic: cfg.name,
        count: cfg.count,
        minutes: cfg.minutes,
        difficulty: 4,
        style: cfg.style,
        language: "en",
      }}
      backTo="/mock"
    />
  );
};

export default MockSat;
