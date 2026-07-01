import { useState } from 'react'
import { BookOpen, ChevronDown } from 'lucide-react'
import { useAccent } from '../lib/ui'

const SECTIONS = [
  {
    id: 'preamble',
    title: 'Preamble',
    content: `To preserve, practice, and making known the principles of our faith, this body of disciples may be governed by the accepted tenets of born again churches. Recognizing the God-ordained responsibility of the Local Church; to stand for the fundamentals of the faith; to teach the Word of God; to evangelize the world; to go and make disciples to all every nation and glorify Jesus Christ; to administer the ordinances; to implement orderliness in all things.

We the disciples of Jesus Christ in Celebration Church World Conquest Ministry in Calamba, Laguna, Philippines, submit to the governance of our church as it is mandated by our Lord Jesus Christ outlined in the following Articles, which form our constitution and bylaws.`,
  },
  {
    id: 'name',
    title: 'Article I — Name',
    content: `The name of this organization is **Celebration Church World Conquest Ministry**.`,
  },
  {
    id: 'legalities',
    title: 'Article II — Church Legalities',
    content: `This church is a free, autonomous and independent body in nature ruled by Leadership Team effort with authority to make determinations for itself according to its bylaws.

The church is duly registered with the Securities and Exchange Commission (SEC) of the Philippines under Republic Act No. 11232 (Revised Corporation Code). Certificate of Incorporation issued on 24 March 2023.

**Company Reg. No.:** 2023030092366-30`,
  },
  {
    id: 'purpose',
    title: 'Article III — Church Statement: Purpose',
    content: `The purpose of this Constitution is to provide guidelines for the ecclesiastical governance of Celebration Church World Conquest Ministry of Calamba City, Laguna, Philippines.

Founded on August 18, 2012, the church exists to preserve, practice, and make known the principles of our faith. We exist to proclaim Jesus Christ (His kingdom and Kingship), teaching, equipping and admonishing every disciple with all wisdom, so that we may present every new creation matured in Christ. To this end we labor with full obedience even to death and having meekness so that the power of Christ will work in us.

*(Colossians 1:28-29)*`,
  },
  {
    id: 'mission',
    title: 'Article III — Mission',
    content: `Our mission is to go and make disciples of all generations, lead them to baptism in the name of the Father and of the Son, and of the Holy Spirit, and to teach them to obey all the commands of Christ.

*(Matthew 28:19-20)*`,
  },
  {
    id: 'vision',
    title: 'Article III — Vision',
    content: `**A. To grow stronger through Worship**
Through our Christ-centered worship, we will experience spiritual transformation resulting in our willingness to respond in service and lifestyle modeled after Christ. We will worship in a progressive and creative manner to embrace the giftedness and diversity of our people and also honor the traditions of our past.

**B. To grow warmer through Fellowship (Life Groups — Caring Relationships)**
Through the development and nurturing of caring relationships in every Life Group in both our church family and the community, we will follow Christ's example by living out his boundless love through our ministries and actions.

**C. To grow larger through Evangelism**
We are committed to sharing the gospel and engaging all new believers in the process of their new life journey with Jesus by giving them the proper spiritual nurturing. We build relationships with people where they are — on our campus, in our community and throughout the world with the intent to lead them to a loving relationship with Jesus Christ.

**D. To grow deeper through Intentional Discipleship**
Through the use of spiritual disciplines and biblical studies, we will equip the people of God for every good work of ministry and discipleship by promoting deepening personal relationships with Jesus Christ and allowing them to undergo the Discipleship Process and Leadership Training.

**E. To grow broader through Ministry**
We believe God calls the church to be a constant reminder of what is good and true. Led by the Holy Spirit, we seek to respond to the needs God places before us locally and globally, using resources wisely with servants who are passionate, caring and equipped.`,
  },
  {
    id: 'faith',
    title: 'Article III — Statement of Faith',
    content: `**1. God** — We believe that there is only one true, living and eternal God and that the Godhead is revealed as Father, Son Jesus Christ, and Holy Spirit. *(Deut 6:4, Eph 4:6, Matt 3:16-17, Acts 1:4-5)*

**2. The Bible** — We believe that the Bible is the inspired and infallible word of God and the only Living True Scriptures that has Testimonies of Faith, lessons to learn, commandments to obey, and instructions to follow. *(2 Tim 3:16, Psalm 119:105)*

**3. The Creation of Man** — We believe that God created man in His own image to bring Him honor through obedience and that when man disobeyed, he became a fallen and sinful creature, unable to save himself. *(Gen 1:26-27, Rom 5:12)*

**4. Salvation** — We believe that salvation has been provided for all mankind through the life, death, resurrection, and ascension of Jesus Christ. Salvation can be received only by those who have gone through repentance and faith in the Lord Jesus Christ. *(Heb 2:9, Acts 20:21)*

**5. The Assurance and Endurance** — We believe that those who abide in Christ have the assurance of salvation. However, Christians retain their freedom of choice; therefore, it is possible to fall away from God and be finally lost. *(John 15:5-8, Heb 6:4-6)*

**6. Christian Duties** — We believe that Christians should live faithfully by serving in and through the local Church, praying diligently, witnessing earnestly, practicing tolerance, showing loving kindness, giving as God prospers, and bringing glory to God by conduct. *(Eph 3:20-21, 1 Cor 10:31)*

**7. The Church** — We believe that the Church Universal is the Body of Christ, the fellowship of all believers, and that its members should live under the dominion and authority of Christ, its head. A Local Church is a fellowship of Christians committed to evangelism, discipleship, and worship. *(Eph 4:15, Matt 16:18, 1 Cor 12:27, Heb 10:24-25)*

**8. The Ordinances** — We believe that Water Baptism and the Lord's Supper are ordinances instituted by Christ to be observed by Christians only. The Biblical mode of baptism is immersion and participation in the Lord's Supper should be open to all Christians. *(Matt 3:16-17, Matt 26:26-28)*

**9. Baptism of the Holy Spirit** — We believe that every disciple of the Lord should be Baptized by the Holy Spirit. *(Matt 3:11, Acts 1:5, Acts 19:2, Rom 8:9, John 14:26)*

**10. About Last Things** — We believe in the personal return of Jesus Christ, and in the bodily resurrection of the dead. God will judge mankind by Jesus Christ, reward the righteous, and banish the unrighteous to everlasting punishment. *(John 14:2-3, John 5:25-29)*

**11. The Fall of our Enemy** — We believe that Satan and his comrade are already defeated on the Cross of Jesus and they are bound to hell for eternity. *(Rom 16:20, Rev 20:1-3)*

**12. Intentional Discipleship** — We believe that the Vision for Intentional Discipleship is the strategic system of discipleship of our Lord Jesus Christ in His ministry here on Earth to effectively fulfill the Great Commission in every believer. *(Mark 3:14, Matt 28:19-20)*`,
  },
  {
    id: 'sacraments',
    title: 'Article IV — Sacraments',
    content: `**Baptism** is performed by immersion in the name of the Father, Son and Holy Spirit to all those who profess Christ, officiated by the Senior Pastor or by any of the Pastoral team and the Board of Leaders. The Church shall practice dedication of infants and children officiated by the Senior Pastor or by any of the Pastoral team.

**Communion** shall be administered to professing believers periodically by the Senior Pastor assisted by the Pastoral team or any of the Board of Leaders with a special appointment.`,
  },
  {
    id: 'ordination',
    title: 'Article V — Ordination and Licensing',
    content: `**Ordination of Church Trustees** — The church will consider ordaining duly qualified pastoral, ministerial and executive staff positions as determined by the Church Trustees in accordance with the guidelines of Scripture. All ordained Pastors and Leaders are expected to assist in baptism, communion, prayer and other ministerial duties. Ordained males are expected to be available to officiate weddings and funerals.

**Revocation** — The church reserves the right to revoke ordination in cases such as moral failure or termination of commitment. The decision to rescind or extend ordination shall be at the discretion of the Church Board of Leaders in Presbytery Department.

**Licensing** — The church will consider licensing select individuals on a case-by-case basis for various aspects of ministry and mission. Licenses can be issued for a specific term or indefinite periods at the discretion of the Church Board of Leaders in Presbytery Department.`,
  },
  {
    id: 'governance',
    title: 'Article VIII — Governance Policy',
    content: `The governance of the church is the responsibility of its leaders. Every member of the church board of leaders has a right to express an opinion as long as it demonstrates Christian decorum. Each member is expected to respect the opinion of the majority.

The Leadership Team (Senior Pastor and Board of Leaders) of the church are the spiritual leaders and shall be responsible for the spiritual direction of the Church. The Board of Leaders is comprised of the Pastoral Team, Core Leaders and Primary Leaders that serve as the Church Department Heads and various ministry Coordinators.

**Administrative Department** — providing pastoral care, approving the annual Church budget and all staff monetary allowances, guarding doctrine, administering church discipline, and equipping and developing leaders.

**Presbytery Department** — responsible to hear any accusations against anyone in the Church, investigate, and provide biblical solutions to preserve the unity of the body of Christ.

**Auxiliary Department** — responsible for the growth and development of every Church Group and Association, ensuring every group has sustainable funds, is actively functioning, and all activities are in line with the movement and vision of the Church.`,
  },
  {
    id: 'partnership',
    title: 'Article III (Bylaws) — Covenant Partnership',
    content: `The Partners of the church comprise the Life Group Leaders that are not part of the Board of Leaders, and the Life Group Members that are part of the body of Christ. Partnership indicates a formal commitment to and identification with the church.

**Responsibilities:** (a) continue in spiritual development; (b) participation in church community life; (c) generosity and financial support; (d) development and utilization of spiritual gifts.

**Qualifications:** A partnership candidate must (a) have a credible profession of faith in Jesus Christ; (b) have publicly identified with Christ and His Church through baptism; (c) be willing to submit to the authority of the Church Pastors and Board of Leaders; (d) be willing to participate in the overall ministries and mission; and (e) be approved by the Board of Leaders.

**Church Discipline** — A Partner covenants to submit to the authority of the Church Pastors and Board of Leaders. Disciplinary action may be warranted in cases where a Partner engages in acts which cause harm within the church, or engages in conduct not consistent with the Scriptures.`,
  },
  {
    id: 'history',
    title: 'Article VI — Church History',
    content: `On August 18, 2012, Celebration Church World Conquest Ministry was born through the leadership of Ptr. Neryn Phol G. Hinampas with about 20 people including children at Villa Palao, Banlic, Calamba City, Laguna.

CCWCM was born because of the believers' longing for true Pastoral Care and to obey the Great Commission. The Lord led the Church to embrace Intentional Discipleship through the G12 Vision with the mentorship of Pastor Renato Gutierrez.

The restoration of the church was really visible and those changes led the congregation to modify even the name of the church. When the leaders were caught by the vision, the realization of the word "conquerors" really impressed their hearts — "Every Believer is a Conqueror for Christ." Getting ready to win, disciple, consolidate and send souls, the new name "Celebration Church World Conquest Ministry" was established.

It was the month of August 2013 when the church finally moved to a much better place located at Block 10 Lot 6 and 8 Villa Palao, Banlic, Calamba, Laguna.

Under the divine leadership of God and our Pastor, Neryn Phol and his wife Vivian N. Hinampas, who has the heart of a shepherd, Celebration Church World Conquest Ministry continues to be conquerors of Christ and instruments in the hand of God fulfilling the Great Commission.

*(Matthew 28:10-20)*`,
  },
  {
    id: 'amendments',
    title: 'Article IX — Amendments',
    content: `These bylaws may be amended by a two-thirds vote of members of the Board of Leaders present and voting at any regular church conference. At least four weeks' notice must be given to the church family in writing, designating the articles and section affected and stating the proposed change.

In order to amend the bylaws, the Trustees must appoint a Bylaw Team who will review and draft possible changes, and then the Bylaw Team will present their recommendations to the church for a vote.

This Constitution can only be amended by a vote of at least two-thirds (2/3) of the entire Board of Leaders.`,
  },
]

function Section({ section, defaultOpen }: { section: typeof SECTIONS[0]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section key={section.id} className="border-b border-surface-divider">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded-lg px-1"
        aria-expanded={open}
      >
        <h2 className="text-sm font-semibold text-ink">{section.title}</h2>
        <ChevronDown size={18} strokeWidth={1.5} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="prose-sm pb-5">
          {section.content.split('\n\n').map((para, i) => (
            <p key={i} className="mb-3 text-sm leading-relaxed text-muted whitespace-pre-line">{renderBold(para)}</p>
          ))}
        </div>
      )}
    </section>
  )
}

function renderBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>
    }
    return <span key={i}>{part}</span>
  })
}

export function AboutPage() {
  useAccent()
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BookOpen size={24} strokeWidth={1.5} className="text-primary" />
        <div>
          <h1 className="text-xl font-semibold text-ink">About Our Church</h1>
          <p className="text-sm text-muted">Constitution & Bylaws of Celebration Church World Conquest Ministry</p>
        </div>
      </div>
      <div className="rounded-xl border border-surface-border bg-surface p-5 md:p-8">
        {SECTIONS.map((s, i) => (
          <Section key={s.id} section={s} defaultOpen={i === 0} />
        ))}
      </div>
    </div>
  )
}
