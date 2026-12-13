
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Settings,
  BookOpen,
  HeartHandshake,
  Church,
  ArrowUpRight,
  ShieldCheck,
  LogOut,
  Megaphone,
  ClipboardCheck,
  Wallet,
  Wrench,
  UserRoundCog,
  FileText,
  Scale,
  ClipboardList,
  Handshake,
} from "lucide-react";

import Link from "next/link";

const groups = [
  {
    title: "1. Financial Management",
    description:
      "Manage the church's finances, stewardship and financial accountability.",
    items: [
      {
        name: "Tithes, offerings & donations",
        detail:
          "Record giving, reconcile collections and maintain donor records.",
        icon: Wallet,
        href: "/administration/giving",
        ready: true,
      },
      {
        name: "Expenditure management",
        detail:
          "Expense requests, approval records, receipts, payments and expenditure reports.",
        icon: ClipboardList,
        href: "/administration/expenditure",
        ready: true,
      },
      {
        name: "Finance management",
        detail:
          "Record tithes, offerings, donations and other income with financial summaries.",
        icon: FileText,
        href: "/administration/finance",
        ready: true,
      },
      {
        name: "Payroll",
        detail:
          "Salary records, allowances, deductions, payslips and payroll history.",
        icon: ClipboardList,
        href: "/administration/payroll",
        ready: true,
      },
    ],
  },
  {
    title: "2. Operations & Facilities",
    description:
      "Coordinate church property, facilities, events and service providers.",
    items: [
      {
        name: "Building maintenance",
        detail:
          "Repairs, cleaning, utilities, property security and maintenance schedules.",
        icon: Wrench,
        href: "/administration/facilities",
        ready: true,
      },
      {
        name: "Calendar, events & room bookings",
        detail:
          "Coordinate church services, ministry bookings, weddings, funerals and conferences.",
        icon: CalendarDays,
        href: "/admin/events",
        ready: true,
      },
      {
        name: "Vendor & contract management",
        detail:
          "Supplier contacts, quotations, service agreements and contract renewals.",
        icon: Handshake,
        href: "/administration/vendors",
        ready: true,
      },
    ],
  },
  {
    title: "3. Human Resources & Volunteers",
    description:
      "Support paid staff and organize church volunteers.",
    items: [
      {
        name: "Worker records",
        detail:
          "Staff and volunteer profiles, roles, contact details, service records and leave.",
        icon: UserRoundCog,
        href: "/administration/hr",
        ready: true,
      },
      {
        name: "Volunteer coordination",
        detail:
          "Volunteer directory, teams, schedules, training and resources.",
        icon: HeartHandshake,
        href: "/admin/ministries",
        ready: true,
      },
    ],
  },
  {
    title: "4. Records & Communications",
    description:
      "Maintain accurate church records and coordinate official church-office communications.",
    items: [
      {
        name: "Attendance management",
        detail:
          "Record attendance for church services, meetings, workers and ministry activities.",
        icon: ClipboardCheck,
        href: "/administration/attendance",
        ready: true,
      },
      {
        name: "Membership records",
        detail:
          "Member directory, registration, membership status, baptism and marriage records.",
        icon: Users,
        href: "/admin/members",
        ready: true,
      },
      {
        name: "Office communications & announcements",
        detail:
          "Church notices, weekly bulletins, newsletters and public updates.",
        icon: Megaphone,
        href: "/admin/announcements",
        ready: true,
      },
    ],
  },
  {
    title: "5. Governance & Compliance",
    description:
      "Support responsible governance, documentation, risk controls and leadership accountability.",
    items: [
      {
        name: "Compliance, safety & risk register",
        detail:
          "Track legal and regulatory obligations, insurance, safety policies and screening requirements.",
        icon: ShieldCheck,
        href: "/administration/compliance",
        ready: true,
      },
      {
        name: "Board & trustee administration",
        detail:
          "Meeting agendas, minutes, board papers and distribution of official documents.",
        icon: Scale,
        href: "/administration/governance",
        ready: true,
      },
      {
        name: "Pastor oversight reports",
        detail:
          "Receive and review reports submitted by the Pastor.",
        icon: ClipboardCheck,
        href: "/admin/pastor-reports",
        ready: true,
      },
    ],
  },
];

const quickLinks = [
  {
    name: "Church overview",
    detail: "Administration dashboard",
    icon: LayoutDashboard,
    href: "/administration",
  },
  {
    name: "Members",
    detail: "Member directory",
    icon: Users,
    href: "/admin/members",
  },
  {
    name: "Events & services",
    detail: "Calendar and programmes",
    icon: CalendarDays,
    href: "/admin/events",
  },
  {
    name: "Weekly service schedules",
    detail: "Manage recurring worship times",
    icon: CalendarDays,
    href: "/admin/services",
  },
  {
    name: "Ministries & teams",
    detail: "Departments and volunteers",
    icon: HeartHandshake,
    href: "/admin/ministries",
  },
  {
    name: "Announcements",
    detail: "Church communications",
    icon: BookOpen,
    href: "/admin/announcements",
  },
  {
    name: "Submit report to Head Pastor",
    detail: "Send administrative updates and recommendations",
    icon: ClipboardCheck,
    href: "/administration/submit-report",
  },
  {
    name: "Pastor reports",
    detail: "Review submitted reports",
    icon: ClipboardCheck,
    href: "/admin/pastor-reports",
  },
  {
    name: "Website settings",
    detail: "Church website configuration",
    icon: Settings,
    href: "/admin/settings",
  },
];

export default function ChurchAdministrationDashboard() {
  return (
    <main className="adminShell">
      <aside className="adminSide">
        <Link className="brand" href="/">
          <span className="brandmark">
            <Church />
          </span>

          <span>
            <b>GOSHEN</b>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <p className="sideLabel">ADMIN WORKSPACE</p>

        {quickLinks.map((item, index) => {
          const Icon = item.icon;

          return (
            <Link
              className={index === 0 ? "sideActive" : "sideLink"}
              href={item.href}
              key={item.name}
            >
              <Icon size={17} />
              {item.name}
            </Link>
          );
        })}

        <div className="sideFoot">
          Goshen Adenta Ministries
          <br />
          Church administration & operations
        </div>
      </aside>

      <section className="adminMain">
        <header className="adminTop">
          <span>Administration / Executive overview</span>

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
            <div className="eyebrow plum">
              CHURCH ADMINISTRATION
            </div>

            <h1>
              Administration &
              <br />
              <em>operations workspace.</em>
            </h1>

            <p>
              Oversee church finances, facilities, staff, volunteers,
              records, communications and governance.
            </p>
          </div>

          <span className="adminPill">
            <ShieldCheck size={13} />
            ADMINISTRATIVE ACCESS
          </span>
        </div>

        <div className="adminNotice">
          <b>Administrative role:</b> Responsible for the day-to-day
          management and stewardship of church resources and operations.
          The Pastor has a separate pastoral workspace for spiritual
          leadership and ministry oversight. Administrative access does
          not make the Administrator the Pastor.
        </div>

        <div className="adminQuickGrid">
          {quickLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                className="adminQuickCard"
                href={item.href}
                key={item.name}
              >
                <Icon size={18} />

                <span>
                  <b>{item.name}</b>
                  <small>{item.detail}</small>
                </span>

                <ArrowUpRight size={15} />
              </Link>
            );
          })}
        </div>

        {groups.map((group) => (
          <section
            className="adminResponsibility"
            key={group.title}
          >
            <div className="adminGroupHead">
              <div>
                <div className="eyebrow plum">
                  ADMINISTRATIVE RESPONSIBILITY
                </div>

                <h2>{group.title}</h2>
              </div>

              <p>{group.description}</p>
            </div>

            <div className="moduleGrid">
              {group.items.map((item) => {
                const Icon = item.icon;

                return item.ready ? (
                  <Link
                    className="moduleCard"
                    href={item.href}
                    key={item.name}
                  >
                    <span>
                      <Icon size={21} />
                    </span>

                    <h3>{item.name}</h3>

                    <p>{item.detail}</p>

                    <small className="moduleReady">
                      AVAILABLE
                    </small>

                    <ArrowUpRight
                      size={16}
                      className="moduleArrow"
                    />
                  </Link>
                ) : (
                  <article
                    className="moduleCard modulePlanned"
                    key={item.name}
                  >
                    <span>
                      <Icon size={21} />
                    </span>

                    <h3>{item.name}</h3>

                    <p>{item.detail}</p>

                    <small className="modulePlannedLabel">
                      MODULE TO BE BUILT
                    </small>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </section>
    </main>
  );
}
