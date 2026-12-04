import InteractiveLoginForm from '@/components/auth/interactive-login-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Iniciar Sesión',
    description:
        'Accede a AVALON, tu dashboard financiero inteligente para controlar liquidez, facturas, gastos, tarjetas y agenda.',
};

export default function LoginPage() {
    return (
        <InteractiveLoginForm />
    );
}
