import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ImagePlus, ShieldCheck, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import PreviewableImage from '../components/PreviewableImage';

const CATEGORIES = [
  'Electronics',
  'Wallets & IDs',
  'Keys',
  'Bags & Backpacks',
  'Books & Notes',
  'Clothing & Accessories',
  'Jewelry',
  'Accessories',
  'Other',
];

export default function ReportItem() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [type, setType] = useState('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [campusLocation, setCampusLocation] = useState('');
  const [dateOccurred, setDateOccurred] = useState('');
  const [description, setDescription] = useState('');
  const [verificationQuestion, setVerificationQuestion] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setContactEmail((prev) => prev || user.email || '');
      setContactPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append('title', title);
      formData.append('category', category);
      formData.append('campus_location', campusLocation);
      formData.append('date_occurred', dateOccurred);
      formData.append('description', description);
      formData.append('contact_info', contactEmail);
      if (contactPhone.trim()) {
        formData.append('contact_phone', contactPhone.trim());
      }
      if (type === 'found' && verificationQuestion.trim()) {
        formData.append('verification_question', verificationQuestion.trim());
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await api.post('/items', formData);

      // Sync phone in local AuthContext if user hadn't set one yet
      if (contactPhone.trim() && user && !user.phone && setUser) {
        setUser({ ...user, phone: contactPhone.trim() });
      }

      navigate(`/items/${res.data.item.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit item report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F9FAFB] flex flex-col justify-between">
      <main className="w-full max-w-[680px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-14 sm:pb-20">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            Report an Item
          </h1>
          <p className="text-sm sm:text-base text-gray-500 mt-1.5">
            Please provide as much detail as possible to help with identification.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-8">
          {error && (
            <div className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Lost / Found Toggle Tabs */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setType('lost')}
                className={`rounded-lg py-2.5 px-2.5 sm:py-3 sm:px-4 text-sm sm:text-base font-medium border transition-colors cursor-pointer ${
                  type === 'lost'
                    ? 'bg-[#2B7FFF] border-[#2B7FFF] text-white'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                I Lost an Item
              </button>
              <button
                type="button"
                onClick={() => setType('found')}
                className={`rounded-lg py-2.5 px-2.5 sm:py-3 sm:px-4 text-sm sm:text-base font-medium border transition-colors cursor-pointer ${
                  type === 'found'
                    ? 'bg-[#2B7FFF] border-[#2B7FFF] text-white'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                I Found an Item
              </button>
            </div>

            {/* Item Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Item Name*
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Black Nike Backpack"
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Category*
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Location & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Location*
                </label>
                <input
                  type="text"
                  required
                  value={campusLocation}
                  onChange={(e) => setCampusLocation(e.target.value)}
                  placeholder="Where was it lost/found?"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Date*
                </label>
                <input
                  type="date"
                  required
                  value={dateOccurred}
                  onChange={(e) => setDateOccurred(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 focus:border-[#2B7FFF] focus:outline-none"
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Description*
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Color, brand, distinguishing marks, or circumstances..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
              />
            </div>

            {/* Verification Question for Found Items */}
            {type === 'found' && (
              <div className="rounded-xl bg-[#EFF6FF]/60 border border-blue-100 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <ShieldCheck className="w-4 h-4 text-[#2B7FFF]" />
                  <span>Verification Question (Recommended)</span>
                </div>
                <input
                  type="text"
                  value={verificationQuestion}
                  onChange={(e) => setVerificationQuestion(e.target.value)}
                  placeholder="e.g., What wallpaper is on the lock screen or what is inside?"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                />
                <p className="text-xs text-gray-500">
                  Claimants must answer this privately before you approve their claim.
                </p>
              </div>
            )}

            {/* Item Image Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Item Image (Optional)
              </label>

              {imagePreview ? (
                <div className="relative inline-block w-36 h-36 rounded-xl border border-gray-200 overflow-hidden">
                  <PreviewableImage
                    src={imagePreview}
                    alt="Selected item preview"
                    title="Selected Item Preview"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute top-2 right-2 z-10 rounded-full bg-gray-900/80 text-white p-1 hover:bg-red-600 transition-colors cursor-pointer"
                    aria-label="Remove image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2.5 w-full rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-4 py-3 text-sm text-gray-500 transition-colors cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-gray-500" />
                  <span>Upload a photo of the item (JPG, PNG, WebP)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            {/* Contact Email & Phone Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Contact Email*
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="e.g., 017XXXXXXXX"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-400 focus:border-[#2B7FFF] focus:outline-none"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2">
              <Link
                to="/dashboard"
                className="w-full sm:w-auto text-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-5 py-2.5 text-base font-medium text-gray-600 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto rounded-lg bg-[#2B7FFF] hover:bg-[#1E6CEB] px-6 py-2.5 text-base font-medium text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}