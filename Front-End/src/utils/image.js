// Đọc ảnh chọn từ máy / chụp từ điện thoại, thu nhỏ còn tối đa `max` px rồi đổi thành chuỗi dataURL (JPEG)
// để gửi thẳng lên backend (cột ảnh là LONGTEXT).
export function readPhoto(file, max = 800) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
