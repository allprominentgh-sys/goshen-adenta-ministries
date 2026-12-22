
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
      {
        name: "Church financial reports",
        detail:
          "Consolidated income, expenditure, payroll and monthly financial summaries.",
        icon: FileText,
        href: "/administration/financial-reports",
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
        ready: false,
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
        name: "Worker records & personnel directory",
        detail:
          "Manage pastors, ministry leaders, church workers and volunteers. Active records appear in the member app directory.",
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
        ready: false,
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
        name: "Member registrations",
        detail:
          "Review, approve or reject new Member Portal account registrations.",
        icon: Users,
        href: "/administration/member-registrations",
        ready: true,
      },
      {
        name: "Office communications & announcements",
        detail:
          "Church notices, weekly bulletins, newsletters and public updates.",
        icon: Megaphone,
        href: "/admin/announcements",
        ready: false,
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
        ready: false,
      },
    ],
  },
];

const quickLinks = [
  { name: "Church overview", detail: "Administration dashboard", icon: LayoutDashboard, href: "/administration" },
  { name: "Attendance", detail: "Service and ministry attendance", icon: ClipboardCheck, href: "/administration/attendance" },
  { name: "Giving records", detail: "Tithes, offerings and donations", icon: Wallet, href: "/administration/giving" },
  { name: "Finance management", detail: "Church income records", icon: FileText, href: "/administration/finance" },
  { name: "Financial reports", detail: "Consolidated church financial summary", icon: FileText, href: "/administration/financial-reports" },
  { name: "Expenditure", detail: "Church expenditure records", icon: ClipboardList, href: "/administration/expenditure" },
  { name: "Payroll", detail: "Staff payroll records", icon: ClipboardList, href: "/administration/payroll" },
  { name: "Worker records & personnel directory", detail: "Manage personnel shown in the member app", icon: UserRoundCog, href: "/administration/hr" },
  { name: "Member registrations", detail: "Approve new member portal accounts", icon: Users, href: "/administration/member-registrations" },
  { name: "Facilities", detail: "Building maintenance", icon: Wrench, href: "/administration/facilities" },
  { name: "Vendors & contracts", detail: "Supplier and quotation records", icon: Handshake, href: "/administration/vendors" },
  { name: "Compliance & risk", detail: "Compliance and safety register", icon: ShieldCheck, href: "/administration/compliance" },
  { name: "Board & trustees", detail: "Governance meetings and minutes", icon: Scale, href: "/administration/governance" },
  { name: "Submit report to Head Pastor", detail: "Send administrative updates", icon: ClipboardCheck, href: "/administration/submit-report" },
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
          Goshen Ministries, Adenta Branch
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
