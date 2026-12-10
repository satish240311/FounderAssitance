import { useCollection } from '../../lib';
import { expertLabel, type StaffMember } from '@fast-start/core';

export function Team() {
  const staff = useCollection<StaffMember>('staff');
  const people = Object.entries(staff.data).sort(([, a], [, b]) => a.name.localeCompare(b.name));
  return (
    <>
      <div className="head"><h1>Team</h1></div>
      <p className="sub">
        Experts work on the tasks founders' answers raise in their field. Admins manage the team. Membership lives in the
        <code> staff </code> collection and is checked by the security rules. Until there is a screen for it, admins
        edit that collection in the Firebase console.
      </p>
      <table>
        <thead><tr><th>Name</th><th>Roles</th><th>Reviews in</th></tr></thead>
        <tbody>
          {people.map(([uid, s]) => (
            <tr key={uid}>
              <td><b>{s.name}</b><br /><code>{uid}</code></td>
              <td data-label="Roles">{s.roles.join(', ')}</td>
              <td data-label="Reviews in">{s.expertise.map((e) => expertLabel(e)).join(', ') || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
