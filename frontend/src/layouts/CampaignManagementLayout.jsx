import { Outlet, useOutletContext } from 'react-router-dom'

export default function CampaignManagementLayout() {
  const salesData = useOutletContext()
  return <Outlet context={salesData} />
}
