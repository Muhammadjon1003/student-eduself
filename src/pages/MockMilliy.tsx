import { useParams } from "react-router-dom";
import MockRunner from "@/components/mock/MockRunner";

const SUBJECTS: Record<string, string> = {
  fizika: "Fizika",
  matematika: "Matematika",
  geografiya: "Geografiya",
  kimyo: "Kimyo",
  biologiya: "Biologiya",
  "ona-tili": "Ona tili va adabiyot",
  tarix: "Tarix",
  "rus-tili": "Rus tili",
};

const MockMilliy = () => {
  const { subject } = useParams<{ subject: string }>();
  const name = SUBJECTS[subject || ""] || "Umumiy";
  return (
    <MockRunner
      config={{
        title: `Milliy Sertifikat — ${name}`,
        subtitle: "O'zbekiston Milliy Sertifikat",
        subject: name,
        topic: `Milliy Sertifikat ${name} — universitet darajasidagi murakkab savollar`,
        count: 45,
        minutes: 120,
        difficulty: 5,
        style: "milliy",
      }}
      backTo="/mock"
    />
  );
};

export default MockMilliy;
