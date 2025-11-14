
import { useState, useEffect } from 'react';
import { getStudentProfile, getCredentialsByStudent, createShareToken, StudentProfile, CredentialRecord } from '../utils/supabase';
import { Loader2, Download, Share2, X } from 'lucide-react';

interface ResumeBuilderProps {
  walletAddress: string;
  onClose: () => void;
}

export default function ResumeBuilder({ walletAddress, onClose }: ResumeBuilderProps) {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [credentials, setCredentials] = useState<CredentialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareLinks, setShareLinks] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [profileData, credentialsData] = await Promise.all([
          getStudentProfile(walletAddress),
          getCredentialsByStudent(walletAddress),
        ]);
        setProfile(profileData);
        setCredentials(credentialsData);
      } catch (error) {
        console.error("Error fetching data for resume:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [walletAddress]);

  const handleCreateShareLink = async (credentialId: string) => {
    if (shareLinks[credentialId]) return;

    try {
      const token = await createShareToken(credentialId, "employer");
      if (token) {
        const link = `${window.location.origin}/verify/${token}`;
        setShareLinks(prev => ({ ...prev, [credentialId]: link }));
      }
    } catch (error) {
      console.error("Error creating share link:", error);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4">
        <div className="bg-white rounded-lg p-8 max-w-4xl w-full">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          <p className="text-center mt-4">Building Your Resume...</p>
        </div>
      </div>
    );
  }
  
  if (!profile) {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4">
            <div className="bg-white rounded-lg p-8 max-w-4xl w-full">
                <p className="text-center">Student profile not found.</p>
                <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800">
                    <X className="w-6 h-6" />
                </button>
            </div>
        </div>
      );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center p-4 print:p-0 print:bg-white">
      <div className="bg-white rounded-lg p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto print:max-h-full print:overflow-visible">
        <div className="flex justify-between items-center mb-6 print:hidden">
          <h2 className="text-3xl font-bold text-gray-900">Resume Builder</h2>
          <div className="flex items-center gap-4">
            <button
              onClick={handlePrint}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5 mr-2" />
              Download PDF
            </button>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div id="resume-content" className="prose max-w-none">
          <header className="text-center mb-8">
            <h1 className="text-4xl font-bold">{profile.full_name}</h1>
            <p className="text-lg text-gray-600">{profile.email}</p>
            <p className="text-md text-gray-500">{profile.wallet_address}</p>
          </header>

          <section>
            <h2 className="text-2xl font-semibold border-b pb-2">Education</h2>
            <div className="mt-4">
              <h3 className="text-xl font-bold">{profile.institution_name}</h3>
              <p className="text-md italic">Enrolled since {new Date(profile.enrollment_date).toLocaleDateString()}</p>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-2xl font-semibold border-b pb-2">Verifiable Credentials</h2>
            <div className="mt-4 space-y-6">
              {credentials.map(cred => (
                <div key={cred.id} className="p-4 border border-gray-200 rounded-lg">
                  <h3 className="text-xl font-bold">{cred.degree}</h3>
                  <p className="text-md text-gray-600">Issued by: {cred.institution_name}</p>
                  <p className="text-sm text-gray-500">Issued on: {new Date(cred.issue_date).toLocaleDateString()}</p>
                  <div className="mt-2">
                    {shareLinks[cred.id] ? (
                      <div>
                        <p className="font-semibold">Verification Link:</p>
                        <a href={shareLinks[cred.id]} target="_blank" rel="noopener noreferrer" className="text-blue-600 break-all">{shareLinks[cred.id]}</a>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleCreateShareLink(cred.id)}
                        className="flex items-center text-sm text-blue-600 font-medium hover:underline print:hidden"
                      >
                        <Share2 className="w-4 h-4 mr-1" />
                        Generate Verification Link
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
