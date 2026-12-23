
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, User } from 'lucide-react';
import { renderValue } from '@/utils/renderValue';

interface ResponsiblePersonCardProps {
  policy: any;
}

export const ResponsiblePersonCard = ({ policy }: ResponsiblePersonCardProps) => {
  const responsibleName = renderValue(
    policy?.responsavel_nome || 
    policy?.responsible?.name || 
    policy?.responsible || 
    policy?.segurado ||
    policy?.name
  );

  return (
    <Card className="border-0 shadow-lg rounded-xl bg-background overflow-hidden">
      <CardHeader className="bg-white/80 backdrop-blur-sm border-b border-border pb-4">
        <CardTitle className="flex items-center text-xl font-bold text-foreground font-sf-pro">
          <Shield className="h-6 w-6 mr-3 text-muted-foreground" />
          Responsável
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center shadow-lg">
          <User className="h-10 w-10 text-white" />
        </div>
        <p className="text-xl font-bold text-foreground font-sf-pro">
          {responsibleName || 'Não definido'}
        </p>
      </CardContent>
    </Card>
  );
};
