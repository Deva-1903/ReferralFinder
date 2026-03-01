export interface SearchAction {
  label: string;
  url: string;
  description: string;
  type: "linkedin" | "google";
}

export function generateSearchActions(
  company: string,
  role: string,
  teamKeywords: string[],
  location: string
): SearchAction[] {
  const actions: SearchAction[] = [];
  const encodedCompany = encodeURIComponent(company);
  const encodedRole = encodeURIComponent(role);
  const locationPart = location ? encodeURIComponent(location) : "";

  // 1. LinkedIn People search: Recruiter at company
  actions.push({
    label: `Recruiters at ${company}`,
    url: `https://www.linkedin.com/search/results/people/?keywords=${encodedCompany}%20recruiter&origin=GLOBAL_SEARCH_HEADER`,
    description: `Find recruiters and talent acquisition at ${company}`,
    type: "linkedin",
  });

  // 2. LinkedIn People search: Hiring manager / engineering manager
  actions.push({
    label: `Hiring Managers at ${company}`,
    url: `https://www.linkedin.com/search/results/people/?keywords=${encodedCompany}%20engineering%20manager&origin=GLOBAL_SEARCH_HEADER`,
    description: `Find engineering managers who may be the hiring manager`,
    type: "linkedin",
  });

  // 3. LinkedIn People search: Same role at company
  actions.push({
    label: `${role}s at ${company}`,
    url: `https://www.linkedin.com/search/results/people/?keywords=${encodedCompany}%20${encodedRole}&origin=GLOBAL_SEARCH_HEADER`,
    description: `Find people with the same role at ${company}`,
    type: "linkedin",
  });

  // 4. Google: site:linkedin.com/in + company + role
  actions.push({
    label: `Google: ${role} at ${company} LinkedIn`,
    url: `https://www.google.com/search?q=site%3Alinkedin.com%2Fin+${encodedCompany}+${encodedRole}`,
    description: `Google search for LinkedIn profiles matching role at company`,
    type: "google",
  });

  // 5. Google: site:linkedin.com/in + company + recruiter
  actions.push({
    label: `Google: Recruiter at ${company} LinkedIn`,
    url: `https://www.google.com/search?q=site%3Alinkedin.com%2Fin+${encodedCompany}+recruiter`,
    description: `Google search for recruiters at ${company}`,
    type: "google",
  });

  // 6. LinkedIn: team keyword search
  if (teamKeywords.length > 0) {
    const teamKw = encodeURIComponent(teamKeywords.slice(0, 3).join(" "));
    actions.push({
      label: `Team members: ${teamKeywords.slice(0, 3).join(", ")}`,
      url: `https://www.linkedin.com/search/results/people/?keywords=${encodedCompany}%20${teamKw}&origin=GLOBAL_SEARCH_HEADER`,
      description: `Find people on the specific team using team keywords`,
      type: "linkedin",
    });
  }

  // 7. Google: company + team keywords
  if (teamKeywords.length > 0) {
    const teamKw = encodeURIComponent(teamKeywords.slice(0, 3).join(" "));
    actions.push({
      label: `Google: ${company} team LinkedIn profiles`,
      url: `https://www.google.com/search?q=site%3Alinkedin.com%2Fin+${encodedCompany}+${teamKw}`,
      description: `Google search for team-specific LinkedIn profiles`,
      type: "google",
    });
  }

  // 8. LinkedIn: role + location
  if (location) {
    actions.push({
      label: `${role} in ${location}`,
      url: `https://www.linkedin.com/search/results/people/?keywords=${encodedRole}%20${locationPart}&origin=GLOBAL_SEARCH_HEADER`,
      description: `Find people with same role in ${location}`,
      type: "linkedin",
    });
  }

  // 9. Google: company hiring posts
  actions.push({
    label: `Google: ${company} hiring posts`,
    url: `https://www.google.com/search?q=site%3Alinkedin.com+${encodedCompany}+%22we+are+hiring%22+${encodedRole}`,
    description: `Find LinkedIn posts about hiring at ${company}`,
    type: "google",
  });

  // 10. LinkedIn: alumni / former employees
  actions.push({
    label: `People who worked at ${company}`,
    url: `https://www.linkedin.com/search/results/people/?keywords=${encodedCompany}&origin=GLOBAL_SEARCH_HEADER&pastCompany=${encodedCompany}`,
    description: `Find alumni or former employees of ${company}`,
    type: "linkedin",
  });

  return actions.slice(0, 10);
}
