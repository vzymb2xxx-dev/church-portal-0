import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { BookOpen, ChevronDown, Mic, Image as ImageIcon, Video, Play, Pause, Volume2, X, ChevronLeft, ChevronRight, Eye } from 'lucide-react'
import { useAccent } from '../lib/ui'

// --- Constitution data ---
const CONSTITUTION_SECTIONS = [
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

// --- Podcasts data ---
interface PodcastEpisode {
  id: number
  title: string
  speaker: string
  date: string
  duration: string
  description: string
  audioUrl: string
}

const PODCAST_EPISODES: PodcastEpisode[] = [
  {
    id: 1,
    title: 'Living out the G12 Vision',
    speaker: 'Ptr. Neryn Phol Hinampas',
    date: 'June 28, 2026',
    duration: '45:12',
    description: 'A deep dive into intentional discipleship and the structural mapping of the G12 strategy to win, consolidate, disciple, and send leaders.',
    audioUrl: '',
  },
  {
    id: 2,
    title: 'The Commands of Christ - Part 1',
    speaker: 'Vivian N. Hinampas',
    date: 'June 21, 2026',
    duration: '52:08',
    description: 'Exploring the first subset of the foundational commands of Jesus Christ and how to cultivate them in daily life group fellowships.',
    audioUrl: '',
  },
  {
    id: 3,
    title: 'Harvest Stage Incubation & Incarnation',
    speaker: 'Ralph Bucao',
    date: 'June 14, 2026',
    duration: '38:40',
    description: 'Preparing the leadership teams for the mid-year NLJ retreats, focusing on prayer night organization and consolations.',
    audioUrl: '',
  },
  {
    id: 4,
    title: 'The Covenant Partnership Framework',
    speaker: 'Ptr. Neryn Phol Hinampas',
    date: 'May 31, 2026',
    duration: '49:15',
    description: 'Explaining the roles, duties, and scriptural backing of local church covenant partners and core group coordinators.',
    audioUrl: '',
  },
]

// --- Photos data ---
interface PhotoItem {
  id: number
  src: string
  title: string
  category: 'Worship' | 'Community' | 'Youth' | 'Outreach'
  date: string
  description: string
}

const PHOTO_ITEMS: PhotoItem[] = [
  {
    id: 1,
    src: '/images/731396402_1021426497041774_6070593349446159090_n.jpg',
    title: 'Celebration Family Assembly',
    category: 'Community',
    date: 'June 2026',
    description: 'Celebration Church family gathers for leadership consolidation and vision alignment.'
  },
  {
    id: 2,
    src: '/images/731614536_1537463104400928_474195608563184661_n.jpg',
    title: 'Sunday Worship Service',
    category: 'Worship',
    date: 'June 2026',
    description: 'A vibrant Sunday celebration filled with passionate praise and reflective worship.'
  },
  {
    id: 3,
    src: '/images/732299037_865359316645115_8274530742748260217_n.jpg',
    title: 'Youth Org Gathering',
    category: 'Youth',
    date: 'May 2026',
    description: 'Young people coming together to seek God, learn discipleship, and fellowship.'
  },
  {
    id: 4,
    src: '/images/733935288_1421300363142527_1792101131486383381_n.jpg',
    title: 'Life Group Fellowship',
    category: 'Community',
    date: 'May 2026',
    description: 'Small groups meeting in homes to review NLJ lessons and share testimonies.'
  },
  {
    id: 5,
    src: '/images/734896430_1326139052432951_6393148689094503430_n.jpg',
    title: 'Children Ministry Outing',
    category: 'Outreach',
    date: 'April 2026',
    description: 'Sunday School children engaging in bible crafts and values teaching.'
  }
]

// --- Videos data ---
interface VideoItem {
  id: number
  title: string
  speaker: string
  date: string
  duration: string
  thumbnailUrl: string
  youtubeUrl?: string
}

const VIDEO_ITEMS: VideoItem[] = [
  {
    id: 1,
    title: 'Fulfilling the Great Commission Daily',
    speaker: 'Ptr. Neryn Phol Hinampas',
    date: 'June 28, 2026',
    duration: '1:12:45',
    thumbnailUrl: 'bg-gradient-to-r from-red-600 to-orange-500',
  },
  {
    id: 2,
    title: 'Spiritual Authority and Leadership',
    speaker: 'Ralph Bucao',
    date: 'June 14, 2026',
    duration: '58:20',
    thumbnailUrl: 'bg-gradient-to-r from-blue-600 to-teal-500',
  },
  {
    id: 3,
    title: 'Walking in Holiness and Grace',
    speaker: 'Vivian N. Hinampas',
    date: 'May 31, 2026',
    duration: '1:04:10',
    thumbnailUrl: 'bg-gradient-to-r from-purple-600 to-indigo-500',
  },
]

export function AboutPage() {
  useAccent()
  const { tab = 'constitution' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  // For Podcast Player Mock
  const [playingEpisode, setPlayingEpisode] = useState<PodcastEpisode>(PODCAST_EPISODES[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [playProgress, setPlayProgress] = useState(35) // percentage
  const [volume, setVolume] = useState(80)
  const [isMuted, setIsMuted] = useState(false)
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  // For Photo Lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [photoFilter, setPhotoFilter] = useState<'All' | 'Worship' | 'Community' | 'Youth' | 'Outreach'>('All')

  // For Video Player Mock
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null)
  const [videoPlaying, setVideoPlaying] = useState(false)

  // Podcast progress simulation
  useEffect(() => {
    if (isPlaying) {
      progressInterval.current = setInterval(() => {
        setPlayProgress((prev) => {
          if (prev >= 100) {
            setIsPlaying(false)
            return 0
          }
          return prev + 0.5
        })
      }, 1000)
    } else if (progressInterval.current) {
      clearInterval(progressInterval.current)
    }
    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current)
    }
  }, [isPlaying])

  const handleEpisodePlay = (ep: PodcastEpisode) => {
    setPlayingEpisode(ep)
    setIsPlaying(true)
    setPlayProgress(0)
  }

  const activePhotos = photoFilter === 'All' 
    ? PHOTO_ITEMS 
    : PHOTO_ITEMS.filter(p => p.category === photoFilter)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light">
          <BookOpen size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">About Our Church</h1>
          <p className="text-sm text-muted">Celebration Church World Conquest Ministry Family</p>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-surface-border overflow-x-auto gap-1">
        <button
          onClick={() => navigate('/about/constitution')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'constitution' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <BookOpen size={18} strokeWidth={1.5} />
          Constitution & Bylaws
        </button>
        <button
          onClick={() => navigate('/about/podcast')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'podcast' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Mic size={18} strokeWidth={1.5} />
          Podcast Episodes
        </button>
        <button
          onClick={() => navigate('/about/photos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'photos' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <ImageIcon size={18} strokeWidth={1.5} />
          Photo Gallery
        </button>
        <button
          onClick={() => navigate('/about/videos')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
            tab === 'videos' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'
          }`}
        >
          <Video size={18} strokeWidth={1.5} />
          Video Sermons
        </button>
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        
        {/* --- Constitution & Bylaws --- */}
        {tab === 'constitution' && (
          <div className="rounded-xl border border-surface-border bg-surface p-5 md:p-8 space-y-1">
            {CONSTITUTION_SECTIONS.map((section, i) => (
              <ConstitutionSection key={section.id} section={section} defaultOpen={i === 0} />
            ))}
          </div>
        )}

        {/* --- Podcast Episodes --- */}
        {tab === 'podcast' && (
          <div className="space-y-6">
            {/* Podcast Player Card */}
            <div className="rounded-2xl border border-surface-border bg-gradient-to-br from-surface to-surface-hover p-6 shadow-card max-w-2xl mx-auto">
              <div className="flex flex-col md:flex-row gap-5 items-center">
                {/* Simulated Album Art */}
                <div className="w-32 h-32 rounded-xl bg-primary-light flex items-center justify-center text-primary shadow-inner shrink-0 relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent"></div>
                  <Mic size={48} strokeWidth={1} className="relative z-10 text-primary" />
                </div>
                
                {/* Audio Info and Controls */}
                <div className="flex-1 w-full min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2.5 py-0.5 rounded-full">
                    Sermon Podcast
                  </span>
                  <h3 className="text-base font-bold text-ink mt-2 truncate">{playingEpisode.title}</h3>
                  <p className="text-xs text-muted mt-0.5">{playingEpisode.speaker} · Celebration Church</p>
                  
                  {/* Interactive Waveform / progress bar */}
                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-[10px] text-muted font-mono">
                      {formatTime(Math.round((playProgress / 100) * 2700))}
                    </span>
                    <div 
                      className="flex-1 h-2 rounded-full bg-surface-divider cursor-pointer relative"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect()
                        const pct = ((e.clientX - rect.left) / rect.width) * 100
                        setPlayProgress(pct)
                      }}
                    >
                      <div 
                        className="h-full bg-primary rounded-full transition-all" 
                        style={{ width: `${playProgress}%` }}
                      ></div>
                    </div>
                    <span className="text-[10px] text-muted font-mono">{playingEpisode.duration}</span>
                  </div>

                  {/* Controls Row */}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setIsPlaying(!isPlaying)}
                        className="w-10 h-10 rounded-full bg-primary hover:bg-primary-hover text-bg flex items-center justify-center transition shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                      >
                        {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => setIsMuted(!isMuted)} 
                          className="text-muted hover:text-ink transition"
                          aria-label={isMuted ? 'Unmute' : 'Mute'}
                        >
                          <Volume2 size={16} className={isMuted ? 'opacity-40' : ''} />
                        </button>
                        <input 
                          type="range" 
                          min="0" 
                          max="100" 
                          value={isMuted ? 0 : volume} 
                          onChange={(e) => {
                            setVolume(Number(e.target.value))
                            if (isMuted) setIsMuted(false)
                          }}
                          className="w-16 accent-primary h-1 rounded-lg bg-surface-divider cursor-pointer" 
                        />
                      </div>
                    </div>
                    
                    {/* Bouncing Audio Bars */}
                    {isPlaying && (
                      <div className="flex gap-0.5 h-6 items-end">
                        <div className="w-1 bg-primary rounded-t animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-1 bg-primary rounded-t animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                        <div className="w-1 bg-primary rounded-t animate-bounce" style={{ animationDelay: '0.5s' }}></div>
                        <div className="w-1 bg-primary rounded-t animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-1 bg-primary rounded-t animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Episode List */}
            <div className="max-w-2xl mx-auto space-y-3">
              <h3 className="text-sm font-semibold text-ink px-1">Past Episodes</h3>
              {PODCAST_EPISODES.map((ep) => {
                const isCurrent = playingEpisode.id === ep.id
                return (
                  <div 
                    key={ep.id} 
                    className={`flex items-start gap-4 p-4 rounded-xl border transition cursor-pointer hover:bg-surface-hover ${
                      isCurrent ? 'border-primary bg-primary-light/30' : 'border-surface-border bg-surface'
                    }`}
                    onClick={() => handleEpisodePlay(ep)}
                  >
                    <button 
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition ${
                        isCurrent && isPlaying ? 'bg-primary text-bg' : 'bg-surface-divider text-ink'
                      }`}
                      aria-label="Play episode"
                    >
                      {isCurrent && isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-sm font-semibold text-ink leading-tight truncate">{ep.title}</h4>
                        <span className="text-[11px] text-muted font-mono whitespace-nowrap">{ep.duration}</span>
                      </div>
                      <p className="text-xs text-muted mt-0.5">{ep.speaker} · {ep.date}</p>
                      <p className="text-xs text-muted mt-2 line-clamp-2">{ep.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* --- Photo Gallery --- */}
        {tab === 'photos' && (
          <div className="space-y-6">
            {/* Filter buttons */}
            <div className="flex gap-2 overflow-x-auto pb-1 border-b border-surface-divider">
              {(['All', 'Worship', 'Community', 'Youth', 'Outreach'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setPhotoFilter(cat)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full border transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring ${
                    photoFilter === cat
                      ? 'bg-primary border-primary text-bg'
                      : 'bg-surface border-surface-border text-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {activePhotos.map((photo) => (
                <div 
                  key={photo.id}
                  onClick={() => {
                    const actualIndex = PHOTO_ITEMS.findIndex(p => p.id === photo.id)
                    setLightboxIndex(actualIndex)
                  }}
                  className="group rounded-xl border border-surface-border bg-surface overflow-hidden hover:shadow-card transition cursor-pointer flex flex-col"
                >
                  {/* Image container */}
                  <div className="aspect-video bg-surface-divider relative overflow-hidden flex items-center justify-center">
                    <img 
                      src={photo.src} 
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-ink/10 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                      <div className="w-10 h-10 rounded-full bg-surface/90 flex items-center justify-center shadow">
                        <Eye size={18} className="text-primary" />
                      </div>
                    </div>
                    <span className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2.5 py-0.5 rounded-full shadow-sm">
                      {photo.category}
                    </span>
                  </div>
                  {/* Details */}
                  <div className="p-4 flex-1 flex flex-col min-w-0">
                    <span className="text-[10px] text-muted font-mono">{photo.date}</span>
                    <h4 className="text-sm font-bold text-ink mt-1 truncate">{photo.title}</h4>
                    <p className="text-xs text-muted mt-1.5 line-clamp-2 flex-1">{photo.description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Lightbox Modal */}
            {lightboxIndex !== null && (
              <div 
                className="fixed inset-0 z-50 bg-ink/95 flex items-center justify-center p-4 md:p-8"
                onClick={() => setLightboxIndex(null)}
              >
                <button 
                  onClick={() => setLightboxIndex(null)}
                  className="absolute top-4 right-4 rounded-full bg-surface-divider/20 hover:bg-surface-divider/40 text-bg p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                  aria-label="Close Lightbox"
                >
                  <X size={24} />
                </button>

                {/* Left Arrow */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxIndex((prev) => (prev! === 0 ? PHOTO_ITEMS.length - 1 : prev! - 1))
                  }}
                  className="absolute left-4 rounded-full bg-surface-divider/20 hover:bg-surface-divider/40 text-bg p-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                  aria-label="Previous Photo"
                >
                  <ChevronLeft size={24} />
                </button>

                {/* Image and Info */}
                <div 
                  className="max-w-4xl max-h-[85vh] flex flex-col items-center gap-4 bg-surface rounded-2xl overflow-hidden border border-surface-border p-4 shadow-2xl relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <img 
                    src={PHOTO_ITEMS[lightboxIndex].src} 
                    alt={PHOTO_ITEMS[lightboxIndex].title} 
                    className="max-w-full max-h-[60vh] object-contain rounded-lg"
                  />
                  <div className="w-full text-left">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary-light px-2.5 py-0.5 rounded-full inline-block">
                      {PHOTO_ITEMS[lightboxIndex].category}
                    </span>
                    <h3 className="text-base font-bold text-ink mt-2">{PHOTO_ITEMS[lightboxIndex].title}</h3>
                    <p className="text-xs text-muted font-mono mt-0.5">Taken: {PHOTO_ITEMS[lightboxIndex].date}</p>
                    <p className="text-xs text-muted mt-2 leading-relaxed">{PHOTO_ITEMS[lightboxIndex].description}</p>
                  </div>
                </div>

                {/* Right Arrow */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setLightboxIndex((prev) => (prev! === PHOTO_ITEMS.length - 1 ? 0 : prev! + 1))
                  }}
                  className="absolute right-4 rounded-full bg-surface-divider/20 hover:bg-surface-divider/40 text-bg p-3 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                  aria-label="Next Photo"
                >
                  <ChevronRight size={24} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* --- Video Sermons --- */}
        {tab === 'videos' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {VIDEO_ITEMS.map((video) => (
                <div 
                  key={video.id}
                  className="rounded-xl border border-surface-border bg-surface overflow-hidden hover:shadow-card transition flex flex-col cursor-pointer"
                  onClick={() => {
                    setActiveVideo(video)
                    setVideoPlaying(false)
                  }}
                >
                  {/* Simulated Thumbnail */}
                  <div className={`aspect-video ${video.thumbnailUrl} relative flex items-center justify-center text-bg`}>
                    <Play size={40} className="opacity-80 group-hover:opacity-100 drop-shadow-md" fill="currentColor" />
                    <span className="absolute bottom-2 right-2 text-[10px] font-mono bg-ink/70 px-2 py-0.5 rounded text-bg">
                      {video.duration}
                    </span>
                  </div>
                  {/* Info */}
                  <div className="p-4 flex-1 flex flex-col">
                    <span className="text-[10px] text-muted font-mono">{video.date}</span>
                    <h4 className="text-sm font-bold text-ink mt-1 line-clamp-1">{video.title}</h4>
                    <p className="text-xs text-muted mt-1">{video.speaker} · Celebration Church</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Video Player Modal Mock */}
            {activeVideo && (
              <div 
                className="fixed inset-0 z-50 bg-ink/80 flex items-center justify-center p-4"
                onClick={() => setActiveVideo(null)}
              >
                <div 
                  className="w-full max-w-3xl rounded-2xl bg-surface border border-surface-border shadow-2xl overflow-hidden flex flex-col"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Player header */}
                  <div className="flex justify-between items-center px-5 py-3 border-b border-surface-divider">
                    <h3 className="text-sm font-semibold text-ink truncate">{activeVideo.title}</h3>
                    <button 
                      onClick={() => setActiveVideo(null)}
                      className="rounded-lg p-1 text-muted hover:text-ink transition hover:bg-surface-hover"
                      aria-label="Close video player"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Player Body */}
                  <div className="aspect-video bg-black relative flex items-center justify-center text-white">
                    {videoPlaying ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 p-8 text-center select-none">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-4"></div>
                        <p className="text-sm text-zinc-300 font-medium">Streaming Video Message...</p>
                        <p className="text-xs text-zinc-500 mt-2 font-mono">{activeVideo.speaker} - Calamba Campus</p>
                        <button 
                          onClick={() => setVideoPlaying(false)}
                          className="mt-6 flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-bg rounded-lg text-xs font-semibold transition"
                        >
                          <Pause size={14} fill="currentColor" />
                          Pause Simulation
                        </button>
                      </div>
                    ) : (
                      <div className={`absolute inset-0 ${activeVideo.thumbnailUrl} flex flex-col items-center justify-center`}>
                        <button 
                          onClick={() => setVideoPlaying(true)}
                          className="w-16 h-16 rounded-full bg-primary hover:bg-primary-hover flex items-center justify-center text-bg shadow-lg transition transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                          aria-label="Start play simulation"
                        >
                          <Play size={26} fill="currentColor" className="ml-1" />
                        </button>
                        <p className="text-xs text-white/80 font-semibold mt-4 shadow-sm">Click to watch sermon ({activeVideo.duration})</p>
                      </div>
                    )}
                  </div>

                  {/* Video Details */}
                  <div className="p-5 border-t border-surface-divider space-y-3">
                    <div>
                      <h4 className="text-sm font-bold text-ink">{activeVideo.title}</h4>
                      <p className="text-xs text-muted mt-0.5">{activeVideo.speaker} · {activeVideo.date}</p>
                    </div>
                    
                    {/* Simulated Comments Section */}
                    <div className="border-t border-surface-divider pt-3 space-y-2">
                      <p className="text-xs font-semibold text-ink">Comments (2)</p>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        <div className="bg-surface-hover rounded-lg p-2.5">
                          <p className="text-[11px] font-bold text-ink">Ailene Tumobo</p>
                          <p className="text-xs text-muted mt-0.5">Such a timely sermon, Pastor! Ready to win and consolidate!</p>
                        </div>
                        <div className="bg-surface-hover rounded-lg p-2.5">
                          <p className="text-[11px] font-bold text-ink">Jericho Recacho</p>
                          <p className="text-xs text-muted mt-0.5">Hallelujah! Excellent word. Highly recommended to our Worship Team.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}

// --- Constitution Section helper component ---
function ConstitutionSection({ section, defaultOpen }: { section: typeof CONSTITUTION_SECTIONS[0]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section key={section.id} className="border-b border-surface-divider last:border-b-0">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring rounded-lg px-1 group"
        aria-expanded={open}
      >
        <h2 className="text-sm font-semibold text-ink group-hover:text-primary transition-colors">{section.title}</h2>
        <ChevronDown size={18} strokeWidth={1.5} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="prose-sm pb-5 px-1 animate-dropdown-in">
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

// Time formatter helper
function formatTime(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${s < 10 ? '0' : ''}${s}`
}
