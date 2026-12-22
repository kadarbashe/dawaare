import { Avatar } from "@/components/ui/avatar";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/status-badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { format_date, plural } from "@/lib/format";

type StaffMember = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  number: string | null;
  role: string;
  createdAt: Date;
};

/** Everyone who can sign in to the shop. */
export default function SellersList({ users }: { users: StaffMember[] }) {
  const seller_count = users.filter((user) => user.role === "SELLER").length;

  return (
    <Card>
      <CardHeader
        title="Staff"
        note={`${plural(seller_count, "seller")} and ${plural(users.length - seller_count, "admin")}`}
      />
      <div className="border-t border-border">
        <Table>
          <THead>
            <tr>
              <TH>Name and email</TH>
              <TH className="max-md:hidden">Phone</TH>
              <TH className="max-md:pr-5">Role</TH>
              <TH className="max-md:hidden">Joined</TH>
            </tr>
          </THead>
          <TBody>
            {users.map((user) => (
              <TR key={user.id}>
                <TD className="w-full max-w-0 py-2.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} image={user.image} size={36} />
                    <div className="min-w-0 flex-1">
                      {/* Names of added sellers are stored in lower case. */}
                      <p className="truncate font-medium capitalize">
                        {user.name}
                      </p>
                      <p className="truncate text-faint">{user.email}</p>
                      {user.number && (
                        <p className="truncate text-faint tabular-nums md:hidden">
                          {user.number}
                        </p>
                      )}
                      {/* They can't sign in before they do this. */}
                      {!user.emailVerified && (
                        <Badge tone="warn" mark="half" className="mt-1">
                          Email not confirmed
                        </Badge>
                      )}
                    </div>
                  </div>
                </TD>
                <TD className="whitespace-nowrap text-muted-foreground tabular-nums max-md:hidden">
                  {user.number || "None"}
                </TD>
                <TD className="whitespace-nowrap max-md:pr-5">
                  {user.role === "ADMIN" ? "Admin" : "Seller"}
                </TD>
                <TD className="whitespace-nowrap text-muted-foreground max-md:hidden">
                  {format_date(user.createdAt)}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </div>
    </Card>
  );
}
