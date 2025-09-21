import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Download, 
  Upload, 
  Database, 
  Shield, 
  Clock, 
  CheckCircle,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

// Mock backup data
const backupHistory = [
  { 
    id: 1, 
    type: 'Automatic', 
    date: '2025-09-21 02:00:00', 
    size: '24.5 MB', 
    status: 'success',
    duration: '3m 45s'
  },
  { 
    id: 2, 
    type: 'Manual', 
    date: '2025-09-20 14:30:00', 
    size: '23.8 MB', 
    status: 'success',
    duration: '3m 12s'
  },
  { 
    id: 3, 
    type: 'Automatic', 
    date: '2025-09-20 02:00:00', 
    size: '23.2 MB', 
    status: 'success',
    duration: '3m 28s'
  },
  { 
    id: 4, 
    type: 'Manual', 
    date: '2025-09-19 16:15:00', 
    size: '22.9 MB', 
    status: 'failed',
    duration: '1m 05s'
  }
];

const BackupManager: React.FC = () => {
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true);
    // Simulate backup creation
    await new Promise(resolve => setTimeout(resolve, 3000));
    toast.success('Backup created successfully!');
    setIsCreatingBackup(false);
  };

  const handleRestoreBackup = (backupId: number) => {
    toast.info(`Restoring backup ${backupId}... This may take a few minutes.`);
  };

  const handleDownloadBackup = (backupId: number) => {
    toast.success(`Downloading backup ${backupId}...`);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-100 text-green-800">Success</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Backup Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Create Backup</h3>
                <p className="text-sm text-muted-foreground">Manual system backup</p>
              </div>
              <Button 
                onClick={handleCreateBackup}
                disabled={isCreatingBackup}
                className="gap-2"
              >
                {isCreatingBackup ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Database className="w-4 h-4" />
                )}
                {isCreatingBackup ? 'Creating...' : 'Backup Now'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Import Data</h3>
                <p className="text-sm text-muted-foreground">Restore from file</p>
              </div>
              <Button variant="outline" className="gap-2">
                <Upload className="w-4 h-4" />
                Import
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Auto Backup</h3>
                <p className="text-sm text-muted-foreground">Daily at 2:00 AM</p>
              </div>
              <Badge className="bg-green-100 text-green-800">
                <Shield className="w-3 h-3 mr-1" />
                Enabled
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Backup History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Backup History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {backupHistory.map((backup) => (
              <div 
                key={backup.id} 
                className="flex items-center justify-between p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(backup.status)}
                  <div>
                    <h4 className="font-medium">
                      {backup.type} Backup #{backup.id}
                    </h4>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{backup.date}</span>
                      <span>Size: {backup.size}</span>
                      <span>Duration: {backup.duration}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  {getStatusBadge(backup.status)}
                  
                  {backup.status === 'success' && (
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDownloadBackup(backup.id)}
                      >
                        <Download className="w-3 h-3 mr-1" />
                        Download
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleRestoreBackup(backup.id)}
                      >
                        <RefreshCw className="w-3 h-3 mr-1" />
                        Restore
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BackupManager;