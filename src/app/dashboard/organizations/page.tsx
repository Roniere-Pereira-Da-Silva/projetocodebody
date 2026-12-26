'use client';

import { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Calendar,
  MapPin,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockOrganizations } from '@/lib/data';
import type { Organization, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Link from 'next/link';

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useLocalStorage<Organization[]>(
    'organizations',
    mockOrganizations
  );
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
  }, []);

  const handleAddOrganization = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    const address = formData.get('address') as string;

    if (!name.trim()) return;

    const newOrg: Organization = {
      id: `org-${Date.now()}`,
      name,
      address,
      createdAt: new Date().toISOString(),
    };

    setOrganizations([...organizations, newOrg]);
    toast({
      title: 'Unidade cadastrada',
      description: `"${name}" foi adicionada à sua rede.`,
    });
    setDialogOpen(false);
  };

  const filteredOrgs = organizations.filter(
    (org) => org.id === currentUser?.schoolId
  );

  if (!currentUser) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Gestão Institucional
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Minha Unidade
          </h1>
          <p className="text-sm text-muted-foreground">
            Dados cadastrais e configurações do ambiente institucional.
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Plus className="h-4 w-4" />
              <span>Nova unidade da rede</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-xl sm:max-w-md">
            <form onSubmit={handleAddOrganization}>
              <DialogHeader>
                <DialogTitle>Nova unidade</DialogTitle>
                <DialogDescription>
                  Adicione uma extensão vinculada à sua organização atual.
                </DialogDescription>
              </DialogHeader>
              <div className="py-5 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="org-name">Nome da unidade</Label>
                  <Input
                    id="org-name"
                    name="name"
                    required
                    placeholder="Ex: Campus Norte"
                    className="h-10 bg-background"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-address">Localidade</Label>
                  <Input
                    id="org-address"
                    name="address"
                    placeholder="Bairro, Cidade"
                    className="h-10 bg-background"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-accent text-accent-foreground hover:bg-accent/90"
                >
                  Salvar unidade
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      <div className="flex items-start gap-3 p-4 rounded-xl border border-border bg-card">
        <ShieldCheck className="h-5 w-5 text-accent shrink-0 mt-0.5" />
        <p className="text-sm text-muted-foreground leading-relaxed">
          Ambiente institucional isolado para{' '}
          <strong className="font-semibold text-foreground">
            {currentUser.schoolName}
          </strong>
          . Turmas, docentes e registros pedagógicos permanecem privados à sua
          unidade.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredOrgs.map((org) => (
          <Card key={org.id} className="flex flex-col justify-between">
            <CardHeader className="pb-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                  <Building2 className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Unidade principal
                </span>
              </div>
              <CardTitle className="text-lg font-bold text-foreground">
                {org.name}
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span>{org.address || 'Endereço não informado'}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pb-5">
              <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Ativa desde
                </span>
                <span className="font-medium text-foreground capitalize">
                  {format(new Date(org.createdAt), 'MMM yyyy', { locale: ptBR })}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Identificador</span>
                <span className="font-mono text-foreground">{org.id}</span>
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button
                asChild
                variant="outline"
                className="w-full justify-between"
              >
                <Link href="/dashboard">
                  <span>Acessar painel</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
