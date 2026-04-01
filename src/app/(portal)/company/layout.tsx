import { CompanyLayoutClient } from "@/components/company-layout-client";

export default function CompanyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CompanyLayoutClient>{children}</CompanyLayoutClient>;
}
