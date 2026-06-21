import { UserSquare2, Phone, Mail, ExternalLink, LockKeyhole, CheckCircle2, Building2 } from 'lucide-react';

export default function OwnerDetailsCard({ ownerDetails, loading }) {
  if (loading) {
    return (
      <div className="bg-slate-900 border border-slate-700/60 rounded-md p-6 md:p-8 shadow-md w-full h-full flex flex-col justify-center items-center">
        <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
        <p className="text-sm font-semibold text-slate-400">Extracting contact details...</p>
        <p className="text-xs text-slate-500 mt-2 text-center max-w-xs">Scanning listing page for owner or agent phone numbers and emails.</p>
      </div>
    );
  }

  if (!ownerDetails) {
    return (
      <div className="bg-slate-900 border border-slate-700/60 rounded-md p-6 md:p-8 shadow-md w-full h-full flex flex-col justify-center items-center text-center">
        <UserSquare2 className="w-12 h-12 text-slate-700 mb-3" />
        <h3 className="text-base font-bold text-slate-300">Contact Information</h3>
        <p className="text-xs text-slate-500 max-w-xs mt-2">
          Click "Contact Owner" on any nearby listing to extract the poster's direct contact details.
        </p>
      </div>
    );
  }

  const { owner_name, owner_phone, owner_email, owner_type, source_url, requires_login, error } = ownerDetails;

  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-md p-6 md:p-8 shadow-md w-full h-full relative">
      <div className="flex items-center gap-2 mb-6">
        <div className="p-1.5 bg-emerald-500/10 border border-emerald-100/20 rounded-md text-emerald-500">
          <UserSquare2 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">Lister Details</h2>
          <p className="text-xs text-slate-500 font-medium">Contact information extracted from source</p>
        </div>
      </div>

      {error ? (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-md text-rose-400 text-sm">
          Failed to extract details: {error}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Header section with Name & Badge */}
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                {owner_name || 'Name not visible'}
              </h3>
              <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1">
                <Building2 className="w-4 h-4" />
                Posted by {owner_type || 'Unknown'}
              </p>
            </div>
            {requires_login ? (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-bold uppercase tracking-wide">
                <LockKeyhole className="w-3 h-3" /> Hidden
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[10px] font-bold uppercase tracking-wide">
                <CheckCircle2 className="w-3 h-3" /> Public
              </span>
            )}
          </div>

          <div className="h-px w-full bg-slate-800" />

          {/* Contact Details Grid */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded bg-slate-800 text-slate-400 shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Phone Number</p>
                {owner_phone ? (
                  <a href={`tel:${owner_phone.replace(/\D/g, '')}`} className="text-lg font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer">
                    {owner_phone}
                  </a>
                ) : requires_login ? (
                  <p className="text-sm text-slate-300 font-medium italic mt-0.5">Hidden behind login on source site</p>
                ) : (
                  <p className="text-sm text-slate-500 mt-0.5">Not found on listing page</p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded bg-slate-800 text-slate-400 shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Email Address</p>
                {owner_email ? (
                  <a href={`mailto:${owner_email}`} className="text-sm font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer block mt-0.5">
                    {owner_email}
                  </a>
                ) : (
                  <p className="text-sm text-slate-500 mt-0.5">Not provided</p>
                )}
              </div>
            </div>
          </div>

          {/* Source Link */}
          {source_url && (
            <div className="pt-4 mt-2">
              <a 
                href={source_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-md transition-all duration-200 flex items-center justify-center gap-2 shadow-sm cursor-pointer text-sm"
              >
                View Original Listing <ExternalLink className="w-4 h-4" />
              </a>
              {requires_login && (
                <p className="text-[10px] text-center text-slate-500 mt-2">
                  You may need to log in to the original site to view contact details.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
