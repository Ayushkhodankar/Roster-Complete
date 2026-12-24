import { createContext, useContext } from "react";
export type Profile = {
  displayName: string;
  email: string;
  jobTitle: string;
  company: string;
  location: string;
  bio: string;
  avatar: string;
  version: number;
};
export type Session = {
  setupAvailable: boolean;
  demoAvailable: boolean;
  profile: Profile | null;
};
export const AccountContext = createContext<
  Session & { update: (next: Session) => void }
>(null!);
export const useAccount = () => useContext(AccountContext);
