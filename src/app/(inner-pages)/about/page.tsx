import MinimalNavbar from "app/_components/MinimalNavbar"
import StorefrontFooter from "app/_components/StorefrontFooter"
import AboutPageContent from "../[countryCode]/(main)/about/page"

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <MinimalNavbar />
      <AboutPageContent />
      <StorefrontFooter />
    </div>
  )
}
