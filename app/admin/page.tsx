
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Radio,
  BookOpen,
  Eye,
  LockKeyhole,
  ArrowUpRight,
  LogOut,
  Church,
  Activity,
  Settings,
} from "lucide-react";
import Link from "next/link";

const oversight = [
  {
    title: "Church Administration",
    description:
      "Create the authorised Church Administrator account. The administrator operates the Church Administration workspace separately.",
    href: "/admin/users?role=administrator",
    icon: LayoutDashboard,
  },
  {
    title: "Media Department",
    description:
      "Create the authorised Media account. Media staff operate their own workspace separately.",
    href: "/admin/users?role=media",
    icon: Radio,
  },
  {
    title: "Pastor Workspace",
    description:
      "Create the authorised Pastor account. The pastor operates the Pastor Workspace separately.",
    href: "/admin/users?role=pastor",
    icon: BookOpen,
  },
  {
    title: "Staff Accounts",
    description:
      "Create and manage authorised staff accounts and their access permissions.",
    href: "/admin/users",
    icon: Users,
  },
];

const responsibilities = [
  {
    title: "Central oversight",
    description:
      "Maintain visibility across the church platform and its authorised departments.",
    icon: Eye,
  },
  {
    title: "Security and access control",
    description:
      "Monitor account access, role boundaries and application security.",
    icon: LockKeyhole,
  },
  {
    title: "Accountability",
    description:
      "Review departmental activity and ensure responsibilities remain properly assigned.",
    icon: Activity,
  },
  {
    title: "Platform supervision",
    description:
      "Oversee the overall church platform, system configuration and departmental access.",
    icon: Settings,
  },
];

export default function SuperAdminDashboard() {
  return (
    <main className="adminShell">
      <aside className="adminSide">
        <Link className="brand" href="/">
          <span className="brandmark">
            <Church />
          </span>

          <span>
            <b>GOSHEN</b>
            <small>SUPER ADMIN</small>
          </span>
        </Link>

        <p className="sideLabel">CENTRAL MANAGEMENT</p>

        <Link className="sideActive" href="/admin">
          <ShieldCheck size={17} />
          Super Admin overview
        </Link>

        <Link className="sideLink" href="/admin/users?role=administrator">
          <LayoutDashboard size={17} />
          Church Administration
        </Link>

        <Link className="sideLink" href="/admin/users?role=media">
          <Radio size={17} />
          Media Department
        </Link>

        <Link className="sideLink" href="/admin/users?role=pastor">
          <BookOpen size={17} />
          Pastor workspace
        </Link>

        <Link className="sideLink" href="/admin/users">
          <Users size={17} />
          Staff accounts
        </Link>

        <div className="sideFoot">
          Goshen Ministries, Adenta Branch
          <br />
          Central oversight and accountability
        </div>
      </aside>

      <section className="adminMain">
        <header className="adminTop">
          <span>Super Admin / Central oversight</span>

          <div className="adminActions">
            <Link href="/">View public website ↗</Link>

            <form action="/api/admin/logout" method="post">
              <button type="submit">
                <LogOut size={15} />
                Sign out
              </button>
            </form>
          </div>
        </header>

        <div className="adminWelcome">
          <div>
            <div className="eyebrow plum">CENTRAL OVERSIGHT</div>

            <h1>
              Super Admin
              <br />
              <em>control centre.</em>
            </h1>

            <p>
              Central supervision of Goshen Ministries, Adenta Branch' digital
              platform. Monitor departments, review access and maintain
              accountability without taking over their daily responsibilities.
            </p>
          </div>

          <span className="adminPill">
            <ShieldCheck size={13} />
            SUPER ADMIN
          </span>
        </div>

        <div className="adminNotice">
          <b>Role boundary:</b> Super Admin is responsible for central
          supervision, system security, staff access and accountability.
          Church Administration, Media and the Pastor retain responsibility
          for their respective daily operations.
        </div>

        <section className="adminResponsibility">
          <div className="adminGroupHead">
            <div>
              <div className="eyebrow plum">DEPARTMENT ACCESS</div>
              <h2>Department workspaces</h2>
            </div>

            <p>
              These links create department accounts only. They do not open or grant access to department workspaces.
            </p>
          </div>

          <div className="moduleGrid">
            {oversight.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  className="moduleCard"
                  href={item.href}
                  key={item.href}
                >
                  <span>
                    <Icon size={21} />
                  </span>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>

                  <small className="moduleReady">CREATE DEPARTMENT ACCOUNT</small>

                  <ArrowUpRight
                    size={16}
                    className="moduleArrow"
                  />
                </Link>
              );
            })}
          </div>
        </section>

        <section className="adminResponsibility">
          <div className="adminGroupHead">
            <div>
              <div className="eyebrow plum">SUPER ADMIN RESPONSIBILITIES</div>
              <h2>Security and accountability</h2>
            </div>
          </div>

          <div className="moduleGrid">
            {responsibilities.map((item) => {
              const Icon = item.icon;

              return (
                <article className="moduleCard" key={item.title}>
                  <span>
                    <Icon size={21} />
                  </span>

                  <h3>{item.title}</h3>

                  <p>{item.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="adminResponsibility">
          <div className="adminGroupHead">
            <div>
              <div className="eyebrow plum">PERMISSION POLICY</div>
              <h2>Role separation</h2>
            </div>
          </div>

          <div className="adminNotice">
            <LockKeyhole size={16} />

            Super Admin access does not automatically grant permission to
            perform every departmental operation. Server-side role and
            permission checks must enforce the boundaries for each action.
          </div>

          <p className="sideFoot">
            <Eye size={15} />
            All access remains subject to the permissions enforced by the
            application.
          </p>
        </section>
      </section>
    </main>
  );
}
