import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

import { ROUTES } from "@/lib/constants";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VerifyOtpForm } from "@/components/forms";

export const metadata = {
  title: "Vérifier mon compte | ACCEENT Mentoring",
  description:
    "Validez votre compte ACCEENT Mentoring à l'aide du code de vérification reçu par email.",
};

export default function VerifyAccountPage() {
  return (
    <Card className="w-full max-w-md shadow-lg border-border">
      <CardHeader className="text-center space-y-1 pb-4">
        <div className="mx-auto w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-2">
          <ShieldCheck className="h-5 w-5" aria-hidden />
        </div>
        <CardTitle className="text-2xl font-bold text-primary">
          Vérifier mon compte
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">
          Saisissez votre adresse email et le code à 6 chiffres reçu pour activer
          votre compte.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Suspense fallback={null}>
          <VerifyOtpForm />
        </Suspense>
      </CardContent>

      <CardFooter className="flex justify-center border-t border-border pt-4">
        <Link
          href={ROUTES.AUTH.LOGIN}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-secondary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span>Retour à la page de connexion</span>
        </Link>
      </CardFooter>
    </Card>
  );
}
