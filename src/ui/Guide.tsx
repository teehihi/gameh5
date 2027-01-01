import { useState } from 'react'
import { ArrowRight, Clock3, Hand, Shield, Swords, Trophy } from 'lucide-react'
import { Modal, Mark } from './kit'
import { tide, laneName, laneIndices, LANES, SLOTS } from '../engine/model'

export function Guide({
  close,
  current = 1,
  start = 0,
}: {
  close: () => void
  current?: number
  start?: number
}) {
  const [step, setStep] = useState(start)
  const pages = [
    {
      name: 'Bắt đầu',
      icon: <Trophy />,
      body: (
        <>
          <h3>Đưa LP đối thủ về 0</h3>
          <p>
            Hai bên có <b>4.000 LP</b>, 5 lá trên tay và một bộ 24 lá. Đầu lượt rút 1 lá, riêng lượt 1 bỏ
            qua bước này và chưa được tấn công.
          </p>
          <div className="guide-steps">
            <span>Rút bài</span>
            <ArrowRight />
            <span>Chuẩn bị</span>
            <ArrowRight />
            <span>Chiến đấu</span>
            <ArrowRight />
            <span>Kết lượt</span>
          </div>
          <p>
            <b>Lượt đầu nên làm gì?</b> Chọn một quái có viền sáng, chọn thế công hoặc thủ, chạm vào ô
            trống sáng lên. Đặt bẫy nếu có, rồi chọn Kết lượt.
          </p>
          <p>
            <Clock3 /> Mỗi lượt có <b>90 giây</b>. Hết giờ tự qua lượt. Hai lượt liên tiếp của mình hết
            giờ hoặc phải rút khi kho bài trống đều bị xử thua.
          </p>
        </>
      ),
    },
    {
      name: 'Dùng bài',
      icon: <Hand />,
      body: (
        <>
          <h3>Chạm chọn hoặc kéo thả</h3>
          <p>
            Chọn lá trên tay để xem tác dụng và các ô sáng. Kéo trực tiếp một quái vào ô để gọi ở thế
            công. Muốn thủ, chọn lá rồi chọn <b>Thủ</b> trước khi đặt.
          </p>
          <p>
            <Mark name="unit" /> <b>Quái</b> · 1 lần gọi thường mỗi lượt. Gọi đặc biệt bao nhiêu lần cũng
            được nếu thỏa điều kiện và còn chỗ. Chủ lực chỉ gọi đặc biệt. Mỗi bên có {LANES} ô quái.
          </p>
          <p>
            <Mark name="spell" /> <b>Phép</b> · Phép tức thì dùng ngay từ tay. Phép duy trì chiếm một ô
            hàng sau (tổng {SLOTS} ô chung phép và bẫy), có thể bỏ khi chuẩn bị. Hai bản cùng tên không
            duy trì đồng thời.
          </p>
          <p>
            <Mark name="trap" /> <b>Bẫy</b> · Đặt úp. Từ lượt sau, bẫy phù hợp tự lật, mỗi sự kiện chỉ
            một lá. Ưu tiên lượt đặt cũ nhất, sau đó từ trái sang phải.
          </p>
        </>
      ),
    },
    {
      name: 'Cột Triều',
      icon: <Mark name="tide" />,
      body: (
        <>
          <h3>Đón trước dòng triều</h3>
          <div className="tide-demo">
            {laneIndices.map((i) => (
              <div className={tide(current) === i ? 'lit' : ''} key={i}>
                <Mark name={i === tide(current) ? 'tide' : 'unit'} />
                <span>{i === tide(current) ? '+200' : laneName(i)}</span>
              </div>
            ))}
          </div>
          <p>
            Quái của <b>cả hai bên</b> ở cột xanh cùng nhận <b>+200 ATK và DEF</b>. Triều đi sang phải
            mỗi lượt rồi vòng lại từ trái. Chỉ số trên sân đã tính mức cộng.
          </p>
          <p>
            Lượt {current} sáng ở <b>{laneName(tide(current))}</b>, lượt {current + 1} sẽ sáng ở{' '}
            <b>{laneName(tide(current + 1))}</b>. Không tự dời được quái. Hãy chọn ô cho lượt tới.
          </p>
          <p>
            <b>Sương mở trận</b> · Riêng lượt 2, chỉ quái ở cột sáng được đánh trực tiếp. Mọi quái thế
            công vẫn có thể đánh quái đối phương.
          </p>
        </>
      ),
    },
    {
      name: 'Chiến đấu',
      icon: <Swords />,
      body: (
        <>
          <h3>Chọn đòn có lợi</h3>
          <p>
            Trong chuẩn bị, mỗi quái đã có từ lượt trước được đổi thế một lần. Chọn <b>Chiến đấu</b> để
            khóa bước chuẩn bị. Mỗi quái thế công được đánh một lần, kể cả vừa gọi.
          </p>
          <p>
            <Swords /> <b>Công gặp công</b> · So ATK. Quái yếu hơn bị phá hủy, chủ mất LP bằng chênh
            lệch. Hòa thì cả hai bị phá hủy và không mất LP.
          </p>
          <p>
            <Shield /> <b>Công gặp thủ</b> · So ATK với DEF. Thắng chỉ phá quái thủ. Thua mất LP bằng
            chênh lệch và giữ quái. Hòa không mất gì.
          </p>
          <p>
            Khi đối phương không còn quái, chọn quái mình rồi chạm chân dung đối thủ để đánh trực tiếp
            bằng ATK. Bẫy có thể đổi kết quả.
          </p>
        </>
      ),
    },
  ]
  return (
    <Modal title="Hướng dẫn" close={close} className="guide">
      <div className="guide-tabs">
        {pages.map((p, i) => (
          <button key={p.name} aria-pressed={i === step} onClick={() => setStep(i)}>
            {p.icon}
            {p.name}
          </button>
        ))}
      </div>
      <div className="guide-copy" key={step}>
        {pages[step].body}
      </div>
      <footer>
        <span>
          {step + 1} / {pages.length}
        </span>
        <button
          className="gold small"
          onClick={() => (step === pages.length - 1 ? close() : setStep(step + 1))}
        >
          {step === pages.length - 1 ? 'Đã hiểu' : 'Tiếp theo'}
          <ArrowRight />
        </button>
      </footer>
    </Modal>
  )
}
