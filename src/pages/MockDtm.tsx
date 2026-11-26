import { useParams } from "react-router-dom";
import MockRunner from "@/components/mock/MockRunner";

const SUBJECTS: Record<string, string> = {
  matematika: "Matematika",
  fizika: "Fizika",
  "ona-tili": "Ona tili va adabiyot",
  tarix: "O'zbekiston tarixi",
  kimyo: "Kimyo",
  biologiya: "Biologiya",
};

const MockDtm = () => {
  const { subject } = useParams<{ subject: string }>();
  const name = SUBJECTS[subject || ""] || "Umumiy";
  return (
    <MockRunner
      config={{
        title: `DTM — ${name}`,
        subtitle: "DTM mock imtihon",
        subject: name,
        topic: `DTM (Davlat test markazi) ${name} formatidagi qiyin testlar`,
        count: 30,
        minutes: 60,
        difficulty: 4,
        style: "dtm",
      }}
      backTo="/mock"
    />
  );
};

export default MockDtm;
