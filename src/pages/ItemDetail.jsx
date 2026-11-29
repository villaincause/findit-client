import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  User,
  Copy,
  Check,
  Clock,
  AlertCircle,
  ArrowLeft,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import PreviewableImage from '../components/PreviewableImage';

const formatReadableDate = (dateStr) => {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, monthIndex, day);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [item, setItem] = useState(null);
  const [userClaim, setUserClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Claim Item Form State
  const [claimantName, setClaimantName] = useState('');
  const [claimantEmail, setClaimantEmail] = useState('');
  const [claimantPhone, setClaimantPhone] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [proofImage, setProofImage] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (user) {
      setClaimantName((prev) => prev || user.full_name || '');
      setClaimantEmail((prev) => prev || user.email || '');
      setClaimantPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const fetchItemDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/items/${id}`);
      setItem(res.data.item);
      setUserClaim(res.data.userClaim || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load item details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItemDetails();
  }, [id]);

  const handleCopy = async (text, fieldKey) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const handleProofImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofImage(file);
    setProofPreview(URL.createObjectURL(file));
  };

  const removeProofImage = () => {
    setProofImage(null);
    setProofPreview(null);
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    setClaimError('');

    if (!itemDescription.trim()) {
      setClaimError('Please describe your item to verify ownership.');
      return;
    }

    setSubmitting(true);
    try {
      const proofSections = [
        `Item Description: ${itemDescription.trim()}`,
        additionalInfo.trim() ? `Additional Info: ${additionalInfo.trim()}` : null,
        `Claimant Contact: ${claimantName.trim()} | ${claimantEmail.trim()}${
          claimantPhone.trim() ? ` | ${claimantPhone.trim()}` : ''
        }`,
      ].filter(Boolean);

      const formData = new FormData();
      formData.append('item_id', item.id);
      formData.append('private_proof', proofSections.join('\n'));
      if (proofImage) {
        formData.append('proof_image', proofImage);
      }

      const res = await api.post('/claims', formData);
      setUserClaim(res.data.claim);
      setItemDescription('');
      setAdditionalInfo('');
      removeProofImage();
    } catch (err) {
      setClaimError(err.response?.data?.message || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const getContactFields = () => {
    if (!item) return { emailValue: null, phoneValue: null };

    const rawContact = (item.contact_info || '').trim();
    const accountEmail = (item.reporter_email || '').trim();
    const isContactAnEmail = rawContact.includes('@');

    const emailValue = isContactAnEmail ? rawContact : accountEmail || null;
    const phoneValue =
      (item.contact_phone || '').trim() ||
      (item.reporter_phone || '').trim() ||
      (rawContact && rawContact.toLowerCase() !== emailValue?.toLowerCase()
        ? rawContact
        : null);

    return { emailValue, phoneValue };
  };

  const { emailValue, phoneValue } = getContactFields();

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
        <main className="w-full max-w-[780px] mx-auto px-4 sm:px-6 pt-12 pb-20 animate-pulse space-y-6">
          <div className="h-9 w-48 bg-gray-200 rounded" />
          <div className="h-96 bg-white rounded-xl border border-gray-200" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
        <main className="w-full max-w-[780px] mx-auto px-4 sm:px-6 pt-12 pb-20">
          <div className="p-5 rounded-xl bg-red-50 border border-red-200 text-base text-red-600">
            {error || 'Item not found.'}
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  /* ============================================================================
     FOUND ITEM VIEW -> "Claim Item" Page
     ============================================================================ */
  if (item.type === 'found') {
    const isOwner = user && user.id === item.reporter_id;

    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
        <main className="w-full max-w-[780px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-14 sm:pb-20">
          <Link
            to="/found"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#2B7FFF] mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Found Items</span>
          </Link>

          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight mb-5 sm:mb-6">
            Claim Item
          </h1>

          {/* Main White Form Container */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
            {/* Inner Gray Card: Finder's Contact Information */}
            <div className="bg-[#F8FAFC] rounded-xl p-4 sm:p-6 mb-6 sm:mb-8">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <h2 className="text-lg font-bold text-gray-900">
                  Finder&apos;s Contact Information
                </h2>
                {userClaim?.status === 'approved' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-sm font-medium text-[#16A34A]">
                    <Check className="w-4 h-4" />
                    <span>Claim Approved</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8">
                <div>
                  <p className="text-sm text-gray-500">Found By</p>
                  <p className="text-base text-gray-900 mt-0.5">
                    {item.reporter_name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Date Found</p>
                  <p className="text-base text-gray-900 mt-0.5">
                    {formatReadableDate(item.date_occurred)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Contact Email</p>
                  {item.can_view_contact && emailValue ? (
                    <a
                      href={`mailto:${emailValue}`}
                      className="text-base text-[#2B7FFF] hover:underline mt-0.5 inline-block break-all"
                    >
                      {emailValue}
                    </a>
                  ) : (
                    <p className="text-base text-gray-500 italic mt-0.5">
                      Unlocked after claim approval
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-sm text-gray-500">Contact Phone</p>
                  {item.can_view_contact ? (
                    phoneValue ? (
                      <a
                        href={`tel:${phoneValue}`}
                        className="text-base text-gray-900 hover:text-[#2B7FFF] mt-0.5 inline-block"
                      >
                        {phoneValue}
                      </a>
                    ) : (
                      <p className="text-base text-gray-400 italic mt-0.5">
                        Not provided
                      </p>
                    )
                  ) : (
                    <p className="text-base text-gray-500 italic mt-0.5">
                      Unlocked after claim approval
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <p className="text-sm text-gray-500">Location Found</p>
                  <p className="text-base text-gray-900 mt-0.5">
                    {item.campus_location}
                  </p>
                </div>
              </div>
            </div>

            {/* Status States if Owner or Already Claimed */}
            {isOwner ? (
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-6 text-center">
                {item.image_url && (
                  <div className="w-56 h-40 mx-auto mb-4 rounded-lg overflow-hidden">
                    <PreviewableImage
                      src={item.image_url}
                      alt={item.title}
                      title={item.title}
                    />
                  </div>
                )}
                <p className="text-base font-medium text-gray-800">
                  You posted this found item report.
                </p>
                <Link
                  to="/dashboard"
                  className="inline-block mt-4 rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-5 py-2.5 text-base font-medium text-white transition-colors"
                >
                  Review Incoming Claims in Dashboard
                </Link>
              </div>
            ) : userClaim && userClaim.status === 'pending' ? (
              <div className="rounded-xl bg-[#FEF3C7]/60 border border-amber-200 p-6">
                <div className="flex items-center gap-2 text-lg font-semibold text-[#B45309]">
                  <Clock className="w-5 h-5 shrink-0" />
                  <span>Claim Submitted — Pending Finder Verification</span>
                </div>
                <p className="text-base text-gray-700 mt-2 whitespace-pre-line">
                  {userClaim.private_proof}
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {item.image_url && (
                    <div className="w-40 h-28 rounded-lg overflow-hidden border border-amber-200">
                      <PreviewableImage
                        src={item.image_url}
                        alt={item.title}
                        title={item.title}
                      />
                    </div>
                  )}
                  {userClaim.proof_image_url && (
                    <div className="w-40 h-28 rounded-lg overflow-hidden border border-amber-200">
                      <PreviewableImage
                        src={userClaim.proof_image_url}
                        alt="Submitted proof"
                        title={`Your Proof — ${item.title}`}
                      />
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-600 mt-3">
                  Track your claim status anytime in your{' '}
                  <Link
                    to="/dashboard"
                    className="text-[#2B7FFF] font-medium hover:underline"
                  >
                    Dashboard
                  </Link>
                  .
                </p>
              </div>
            ) : userClaim && userClaim.status === 'approved' ? (
              <div className="rounded-xl bg-[#DCFCE7]/60 border border-green-200 p-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {item.image_url && (
                    <div className="w-32 h-24 rounded-lg overflow-hidden border border-green-200 shrink-0">
                      <PreviewableImage
                        src={item.image_url}
                        alt={item.title}
                        title={item.title}
                      />
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 text-lg font-semibold text-[#16A34A]">
                      <Check className="w-5 h-5 shrink-0" />
                      <span>Ownership Verified</span>
                    </div>
                    <p className="text-base text-gray-700 mt-1.5">
                      Your claim has been approved. Use the finder&apos;s contact details above to arrange pickup.
                    </p>
                    {userClaim.reviewer_notes && (
                      <p className="text-sm text-gray-700 mt-2">
                        <span className="font-semibold">Finder Note:</span>{' '}
                        {userClaim.reviewer_notes}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Claim Submission Form */
              <form onSubmit={handleClaimSubmit} className="space-y-6">
                {userClaim?.status === 'rejected' && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-sm text-red-700">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Previous claim was declined</p>
                      {userClaim.reviewer_notes && (
                        <p className="mt-1">
                          <span className="font-medium">Finder note:</span>{' '}
                          {userClaim.reviewer_notes}
                        </p>
                      )}
                      <p className="mt-1">
                        You can submit updated proof below if the item is still unclaimed.
                      </p>
                    </div>
                  </div>
                )}

                {claimError && (
                  <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
                    {claimError}
                  </div>
                )}

                {/* Two-Column Middle Row: Image / Proof Upload (Left) + Claimant Inputs (Right) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                  {/* Left Column: 400x300 Box + Upload Proof Button */}
                  <div>
                    <div className="aspect-[4/3] w-full bg-[#D1D5DB] rounded-lg overflow-hidden flex items-center justify-center relative">
                      {proofPreview ? (
                        <>
                          <PreviewableImage
                            src={proofPreview}
                            alt="Proof of ownership preview"
                            title="Proof of Ownership Preview"
                          />
                          <button
                            type="button"
                            onClick={removeProofImage}
                            className="absolute top-2.5 right-2.5 z-10 rounded-full bg-gray-900/80 text-white p-1.5 hover:bg-red-600 transition-colors cursor-pointer"
                            aria-label="Remove proof image"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      ) : item.image_url ? (
                        <PreviewableImage
                          src={item.image_url}
                          alt={item.title}
                          title={item.title}
                        />
                      ) : (
                        <span className="text-3xl font-medium text-gray-500 select-none">
                          400 &times; 300
                        </span>
                      )}
                    </div>

                    <label className="block w-full mt-3.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] py-2.5 px-4 text-base font-medium text-[#2B7FFF] text-center transition-colors cursor-pointer">
                      <span>Upload Proof of Ownership</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleProofImageChange}
                        className="hidden"
                      />
                    </label>

                    <p className="text-sm text-gray-500 text-center mt-2">
                      Upload an image showing proof of ownership
                    </p>
                  </div>

                  {/* Right Column: Your Name, Email Address, Phone Number */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={claimantName}
                        onChange={(e) => setClaimantName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={claimantEmail}
                        onChange={(e) => setClaimantEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={claimantPhone}
                        onChange={(e) => setClaimantPhone(e.target.value)}
                        placeholder="Enter your phone number"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Finder's Verification Question Prompt */}
                {item.verification_question && (
                  <div className="rounded-lg bg-[#EFF6FF]/70 border border-blue-100 p-4">
                    <p className="text-sm font-medium text-[#2B7FFF]">
                      Finder&apos;s Security Question
                    </p>
                    <p className="text-base font-semibold text-gray-900 mt-0.5">
                      {item.verification_question}
                    </p>
                  </div>
                )}

                {/* Describe Your Item */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Describe Your Item
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={itemDescription}
                    onChange={(e) => setItemDescription(e.target.value)}
                    placeholder="Describe identifying details, contents, or answer the finder's security question..."
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                  />
                </div>

                {/* Additional Information */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Additional Information
                  </label>
                  <textarea
                    rows={4}
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    placeholder="Any extra context about where or when you lost the item..."
                    className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                  />
                </div>

                {/* Cancel & Submit Claim Buttons */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
                  <Link
                    to="/found"
                    className="w-full sm:w-auto text-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-6 py-2.5 text-base font-medium text-gray-600 transition-colors"
                  >
                    Cancel
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-6 py-2.5 text-base font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Submit Claim'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  /* ============================================================================
     LOST ITEM VIEW -> "Contact About Item" Page
     ============================================================================ */
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
      <main className="w-full max-w-[760px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-14 sm:pb-20">
        <Link
          to="/lost"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-[#2B7FFF] mb-4 sm:mb-5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Lost Items</span>
        </Link>

        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Contact About Item
          </h1>
          <p className="text-sm sm:text-base text-gray-500 mt-1.5">
            Contact the person regarding the selected item
          </p>
        </div>

        <div className="space-y-6">
          {/* Top Card: Selected Item Summary */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            <div className="w-full sm:w-44 h-36 bg-[#D1D5DB] rounded-lg overflow-hidden flex items-center justify-center shrink-0">
              {item.image_url ? (
                <PreviewableImage
                  src={item.image_url}
                  alt={item.title}
                  title={item.title}
                />
              ) : (
                <span className="text-xl font-medium text-gray-500 select-none">
                  400 &times; 300
                </span>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-gray-900 mb-3">
                {item.title}
              </h2>

              <div className="space-y-2 text-base text-gray-600">
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-gray-700 shrink-0" />
                  <span>{item.campus_location}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-gray-700 shrink-0" />
                  <span>{item.date_occurred}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-gray-700 shrink-0" />
                  <span>{item.reporter_name}</span>
                </div>
              </div>

              {item.description && (
                <p className="text-sm text-gray-500 mt-3 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>

          {/* Bottom Card: Contact Information */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              Contact Information
            </h2>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div
                    className={`flex-1 rounded-lg bg-[#F9FAFB] border border-gray-100 px-4 py-3 text-base truncate ${
                      emailValue ? 'text-gray-700 select-all' : 'text-gray-400 italic'
                    }`}
                  >
                    {emailValue || 'Not provided'}
                  </div>
                  <button
                    type="button"
                    disabled={!emailValue}
                    onClick={() => handleCopy(emailValue, 'email')}
                    className="sm:w-40 whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-lg border border-[#2B7FFF] bg-white hover:bg-blue-50 px-4 py-3 text-base font-medium text-[#2B7FFF] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  >
                    {copiedField === 'email' ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div
                    className={`flex-1 rounded-lg bg-[#F9FAFB] border border-gray-100 px-4 py-3 text-base truncate ${
                      phoneValue ? 'text-gray-700 select-all' : 'text-gray-400 italic'
                    }`}
                  >
                    {phoneValue || 'Not provided'}
                  </div>
                  <button
                    type="button"
                    disabled={!phoneValue}
                    onClick={() => handleCopy(phoneValue, 'phone')}
                    className="sm:w-40 whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-lg border border-[#2B7FFF] bg-white hover:bg-blue-50 px-4 py-3 text-base font-medium text-[#2B7FFF] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  >
                    {copiedField === 'phone' ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" />
                        <span>Copy Phone</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}