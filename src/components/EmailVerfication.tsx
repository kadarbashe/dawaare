import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Tailwind,
} from "@react-email/components";

interface TeamInvitationEmailProps {
  userName: string;
  verificationUrl: string;
  storeName: string;
  role: string;
}

const EmailVerfication = (props: TeamInvitationEmailProps) => {
  const role = props.role === "ADMIN" ? "an admin" : "a seller";

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>
        Confirm your email to sign in to {props.storeName}
      </Preview>
      <Tailwind>
        <Body className="bg-[#f6f7f8] font-sans py-[32px]">
          <Container className="bg-white mx-auto px-[32px] py-[32px] rounded-[12px] max-w-[520px] border border-solid border-[#e6e7e8]">
            <Section>
              <Heading className="text-[20px] font-medium text-[#16191c] mt-0 mb-[16px]">
                Confirm your email
              </Heading>

              <Text className="text-[15px] text-[#4a5157] leading-[24px] mt-0 mb-[24px]">
                Hello {props.userName}. An admin added you to{" "}
                {props.storeName} as {role}. Confirm that this email is yours
                and you can sign in.
              </Text>

              <Button
                href={props.verificationUrl}
                className="bg-[#c2410c] text-white px-[20px] py-[12px] rounded-[8px] text-[15px] font-medium no-underline box-border"
              >
                Confirm email
              </Button>

              <Text className="text-[13px] text-[#666d73] leading-[20px] mt-[24px] mb-[4px]">
                The link works for one hour. If the button does nothing, paste
                this into your browser:
              </Text>
              <Text className="text-[13px] text-[#b83c0a] leading-[20px] mt-0 mb-0 break-all">
                {props.verificationUrl}
              </Text>
            </Section>

            <Section className="border-0 border-t border-solid border-[#e6e7e8] mt-[24px] pt-[16px]">
              <Text className="text-[12px] text-[#666d73] leading-[18px] m-0">
                {props.storeName}, suuqa bacadlayasha, Berbera, Somaliland
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

EmailVerfication.PreviewProps = {
  userName: "Ayaan Warsame",
  verificationUrl: "https://example.com/verify?token=abc123",
  storeName: "Dawaare",
  role: "SELLER",
};

export default EmailVerfication;
