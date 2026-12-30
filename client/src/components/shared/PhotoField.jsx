import { FiUser } from 'react-icons/fi';
import toast from 'react-hot-toast';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Profile photo with a preview. Calls onSelect(file, previewUrl) for a valid image. */
const PhotoField = ({ preview, file, onSelect }) => {
    const handleChange = (e) => {
        const picked = e.target.files[0];
        if (!picked) return;
        if (!TYPES.includes(picked.type)) { toast.error('Only JPEG, PNG, and WebP images are supported'); return; }
        if (picked.size > 5 * 1024 * 1024) { toast.error('Image size must be less than 5MB'); return; }
        const reader = new FileReader();
        reader.onloadend = () => onSelect(picked, reader.result);
        reader.readAsDataURL(picked);
    };

    return (
        <div className="photo-field">
            {preview ? <img src={preview} alt="Your profile" /> : <span className="photo-empty" aria-hidden="true"><FiUser /></span>}
            <div>
                <label htmlFor="profile-photo">Profile photo (optional)</label>
                <input id="profile-photo" type="file" accept={TYPES.join(',')} onChange={handleChange} />
                <p className="form-hint">{file ? `${file.name} will be uploaded when you save.` : 'JPEG, PNG or WebP, up to 5 MB.'}</p>
            </div>
        </div>
    );
};

export default PhotoField;
