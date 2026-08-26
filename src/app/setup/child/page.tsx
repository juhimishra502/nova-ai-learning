import { redirect } from "next/navigation";

/**
 * Compatibility redirect. The setup route was renamed child -> learner
 * (Nova uses the term "learner" throughout). Any existing /setup/child link
 * lands on the current learner setup.
 */
export default function ChildSetupRedirect() {
  redirect("/setup/learner");
}
