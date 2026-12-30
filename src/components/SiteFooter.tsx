import ChangelogDialog from "./ChangelogDialog";
import SupportDialog from "./SupportDialog";

const Out = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="About this page">
        <ChangelogDialog />
        <Out href="https://github.com/PablitoEssasito/wt-battlepass-helper">Source on GitHub</Out>
        <SupportDialog />
        <span>Version {APP_VERSION}</span>
      </nav>
      <p>
        Based on the <Out href="https://github.com/Gardnem6/wt-passhelper">original tool by Gardnem6</Out>.
        Unofficial fan tool, not affiliated with Gaijin Entertainment.
      </p>
    </footer>
  );
}

export default SiteFooter;
