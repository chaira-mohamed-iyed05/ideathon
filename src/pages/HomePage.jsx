import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { HOW_IT_WORKS_STEPS } from "../data/mockData";
import { Hero } from "../components/Hero";
import { ProjectsSection } from "../components/ProjectsSection";
import { TeammatesSection } from "../components/TeammatesSection";
import { HowItWorks } from "../components/HowItWorks";
import { CtaSection } from "../components/CtaSection";

export function HomePage({
  user,
  projects,
  students,
  requestStatusByProject,
  invitedStudentIds,
  neededSkills,
  onToggleNeededSkill,
  onToggleJoin,
  onOpenInvite,
}) {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  return (
    <>
      <Hero />
      <ProjectsSection
        projects={projects}
        currentUserId={user?.id}
        requestStatusByProject={requestStatusByProject}
        onToggleJoin={onToggleJoin}
      />
      <TeammatesSection
        students={students}
        projects={projects}
        currentUserId={user?.id}
        neededSkills={neededSkills}
        onToggleNeededSkill={onToggleNeededSkill}
        invitedStudentIds={invitedStudentIds}
        onOpenInvite={onOpenInvite}
      />
      <HowItWorks steps={HOW_IT_WORKS_STEPS} />
      <CtaSection user={user} />
    </>
  );
}
