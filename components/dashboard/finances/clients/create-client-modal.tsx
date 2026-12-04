'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';
import { ClientForm } from './create-form';
import { useTranslations } from 'next-intl';

export function CreateClientModal() {
  const t = useTranslations('Clients');
  const [isOpen, setIsOpen] = useState(false);

  // 👇 2. "Memorizamos" la función para cerrar el modal
  const handleSuccess = useCallback(() => {
    setIsOpen(false);
  }, []); // El array vacío significa que la función nunca cambia

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="btn-shimmer h-10 px-5 rounded-full w-full sm:w-auto justify-center">
          <UserPlus className="w-4 h-4" />
          <span>{t('newClient')}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className='py-6'>{t('createClientTitle')}</DialogTitle>
        </DialogHeader>
        {/* 👇 3. Pasamos la función memorizada */}
        <ClientForm onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
}